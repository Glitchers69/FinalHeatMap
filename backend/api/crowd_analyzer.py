import os
import cv2
import numpy as np
from ultralytics import YOLO
import logging
from typing import List, Tuple, Optional, Dict
from scipy.ndimage import gaussian_filter
import json
from datetime import datetime

logger = logging.getLogger(__name__)


class CrowdAnalyzer:
    """
    A class for analyzing crowd density in videos using YOLOv8 person detection
    and generating heatmap visualizations.
    """
    
    def __init__(self, model_path: str = "yolov8n.pt"):
        """
        Initialize the CrowdAnalyzer with a YOLOv8 model.
        
        Args:
            model_path: Path to the YOLOv8 model file
        """
        self.model_path = model_path
        self.model = None
        self.person_class_id = 0  # COCO dataset person class ID
        self.load_model()
    
    def load_model(self) -> bool:
        """
        Load the YOLOv8 model.
        
        Returns:
            bool: True if model loaded successfully, False otherwise
        """
        try:
            self.model = YOLO(self.model_path)
            logger.info(f"Successfully loaded YOLOv8 model: {self.model_path}")
            return True
        except Exception as e:
            logger.error(f"Failed to load YOLOv8 model: {e}")
            return False
    
    def detect_persons_in_frame(self, frame: np.ndarray) -> List[Tuple[int, int]]:
        """
        Detect persons in a single frame and return their center coordinates.
        
        Args:
            frame: Input video frame as numpy array
            
        Returns:
            List of (x, y) coordinates representing person centers
        """
        if self.model is None:
            logger.error("Model not loaded")
            return []
        
        try:
            results = self.model(frame, verbose=False)
            person_centers = []
            
            for result in results:
                if result.boxes is not None:
                    boxes = result.boxes.xyxy.cpu().numpy()  # Get bounding boxes
                    confidences = result.boxes.conf.cpu().numpy()  # Get confidences
                    classes = result.boxes.cls.cpu().numpy()  # Get class IDs
                    
                    # Debug: log all detected classes
                    unique_classes = set(int(cls) for cls in classes)
                    logger.debug(f"Detected classes: {unique_classes}")
                    
                    for box, conf, cls in zip(boxes, confidences, classes):
                        logger.debug(f"Detection: class={int(cls)}, confidence={conf:.3f}")
                        if int(cls) == self.person_class_id and conf > 0.3:  # Lower confidence threshold for testing
                            x1, y1, x2, y2 = box
                            center_x = int((x1 + x2) / 2)
                            center_y = int((y1 + y2) / 2)
                            person_centers.append((center_x, center_y))
                            logger.debug(f"Detected person at ({center_x}, {center_y}) with confidence {conf:.3f}")
            
            return person_centers
            
        except Exception as e:
            logger.error(f"Error detecting persons in frame: {e}")
            return []
    
    def process_video(self, video_path: str, sample_rate: int = 5) -> Tuple[np.ndarray, List[Tuple[int, int]], int]:
        """
        Process a video file to extract person locations across sampled frames.
        
        Args:
            video_path: Path to the input video file
            sample_rate: Process every nth frame (default: 5)
            
        Returns:
            Tuple of (representative_frame, all_person_locations, total_frames)
        """
        if not os.path.exists(video_path):
            raise FileNotFoundError(f"Video file not found: {video_path}")
        
        cap = cv2.VideoCapture(video_path)
        if not cap.isOpened():
            raise ValueError(f"Could not open video file: {video_path}")
        
        all_person_locations: List[Tuple[int, int]] = []
        frame_count = 0
        representative_frame = None
        total_frames = int(cv2.VideoCapture(video_path).get(cv2.CAP_PROP_FRAME_COUNT)) if os.path.exists(video_path) else 0
        
        try:
            while True:
                ret, frame = cap.read()
                if not ret:
                    break
                
                # Use the middle frame as representative
                if frame_count == int(cap.get(cv2.CAP_PROP_FRAME_COUNT) // 2):
                    representative_frame = frame.copy()
                
                # Process every nth frame
                if frame_count % sample_rate == 0:
                    person_locations = self.detect_persons_in_frame(frame)
                    all_person_locations.extend(person_locations)
                    logger.info(f"Processing frame {frame_count} of {int(cap.get(cv2.CAP_PROP_FRAME_COUNT))} | detections: {len(person_locations)}")
                
                frame_count += 1
            
            # If no representative frame was set, use the first frame
            if representative_frame is None:
                cap.set(cv2.CAP_PROP_POS_FRAMES, 0)
                ret, representative_frame = cap.read()
            
            logger.info(f"Processed {frame_count} frames, found {len(all_person_locations)} total person detections")
            return representative_frame, all_person_locations, frame_count
            
        finally:
            cap.release()
    
    def create_density_heatmap(self, frame_shape: Tuple[int, int], 
                             person_locations: List[Tuple[int, int]], 
                             blur_sigma: float = 20.0) -> np.ndarray:
        """
        Create a density heatmap from person locations.
        
        Args:
            frame_shape: Shape of the frame (height, width)
            person_locations: List of (x, y) coordinates
            blur_sigma: Gaussian blur sigma value
            
        Returns:
            Heatmap as numpy array
        """
        height, width = frame_shape[:2]
        heatmap = np.zeros((height, width), dtype=np.float32)
        
        # Add density at each person location
        for x, y in person_locations:
            if 0 <= x < width and 0 <= y < height:
                heatmap[y, x] += 1.0
        
        # Apply Gaussian blur to create smooth heatmap
        heatmap = gaussian_filter(heatmap, sigma=blur_sigma)
        
        # Normalize to 0-1 range
        if heatmap.max() > 0:
            heatmap = heatmap / heatmap.max()
        
        return heatmap
    
    def apply_colormap(self, heatmap: np.ndarray, colormap: int = cv2.COLORMAP_JET) -> np.ndarray:
        """
        Apply a color map to the heatmap.
        
        Args:
            heatmap: Normalized heatmap (0-1 range)
            colormap: OpenCV colormap constant
            
        Returns:
            Colored heatmap as BGR image
        """
        # Convert to 8-bit for colormap
        heatmap_8bit = (heatmap * 255).astype(np.uint8)
        
        # Apply colormap
        colored_heatmap = cv2.applyColorMap(heatmap_8bit, colormap)
        
        return colored_heatmap
    
    def overlay_heatmap_on_frame(self, frame: np.ndarray, heatmap: np.ndarray, 
                               alpha: float = 0.6) -> np.ndarray:
        """
        Overlay the heatmap on the original frame.
        
        Args:
            frame: Original frame
            heatmap: Colored heatmap
            alpha: Transparency factor (0-1)
            
        Returns:
            Frame with overlaid heatmap
        """
        # Resize heatmap to match frame size if needed
        if heatmap.shape[:2] != frame.shape[:2]:
            heatmap = cv2.resize(heatmap, (frame.shape[1], frame.shape[0]))
        
        # Blend the heatmap with the frame
        overlay = cv2.addWeighted(frame, 1 - alpha, heatmap, alpha, 0)
        
        return overlay
    
    def analyze_crowd_density(self, video_path: str, output_path: str, 
                            sample_rate: int = 5, blur_sigma: float = 20.0,
                            alpha: float = 0.6) -> dict:
        """
        Complete crowd density analysis pipeline.
        
        Args:
            video_path: Path to input video
            output_path: Path to save the output heatmap overlay
            sample_rate: Frame sampling rate
            blur_sigma: Gaussian blur sigma
            alpha: Heatmap transparency
            
        Returns:
            Dictionary with analysis results and metadata
        """
        try:
            logger.info(f"Starting crowd density analysis for: {video_path}")
            
            # Process video to get person locations (sampled across the entire video)
            representative_frame, person_locations, processed_frames = self.process_video(video_path, sample_rate)
            
            if not person_locations:
                logger.warning("No persons detected in video")
                return {
                    "success": False,
                    "error": "No persons detected in video",
                    "person_count": 0
                }
            
            # Create density heatmap
            heatmap = self.create_density_heatmap(
                representative_frame.shape, 
                person_locations, 
                blur_sigma
            )
            
            # Apply colormap
            colored_heatmap = self.apply_colormap(heatmap)
            
            # Overlay on representative frame
            overlay = self.overlay_heatmap_on_frame(representative_frame, colored_heatmap, alpha)
            
            # Save the result
            os.makedirs(os.path.dirname(output_path), exist_ok=True)
            cv2.imwrite(output_path, overlay)
            
            # Calculate statistics
            max_density = heatmap.max()
            avg_density = heatmap.mean()
            total_persons = len(person_locations)
            
            result = {
                "success": True,
                "output_path": output_path,
                "person_count": total_persons,
                "max_density": float(max_density),
                "avg_density": float(avg_density),
                "analysis_timestamp": datetime.now().isoformat(),
                "video_path": video_path,
                "sample_rate": sample_rate,
                "blur_sigma": blur_sigma,
                "alpha": alpha,
                "processed_frames": processed_frames
            }
            
            logger.info(f"Analysis completed successfully. Found {total_persons} persons.")
            return result
            
        except Exception as e:
            logger.error(f"Error in crowd density analysis: {e}")
            return {
                "success": False,
                "error": str(e),
                "person_count": 0
            }

    def _pixel_to_geo(self, x: int, y: int, frame_shape: Tuple[int, int],
                      center_lat: float, center_lng: float,
                      lat_span: float = 0.02, lng_span: float = 0.02) -> Tuple[float, float]:
        """
        Convert pixel (x,y) in frame to approximate geo coordinates around a provided center.
        This is a simplified mapping assuming a small area (locality-scale) where distortion is minimal.
        lat_span/lng_span control how wide the mapping area is (in degrees).
        """
        h, w = frame_shape[:2]
        # Normalize to [0,1]
        nx = x / max(w - 1, 1)
        ny = y / max(h - 1, 1)
        # Map to degrees around center
        lng = center_lng - (lng_span / 2) + nx * lng_span
        # In image coords, y increases downward; invert for latitude (north is up)
        lat = center_lat + (lat_span / 2) - ny * lat_span
        return lat, lng

    def _top_peaks(self, heatmap: np.ndarray, k: int = 20, suppression_radius: int = 25) -> List[Tuple[int, int, float]]:
        """
        Extract top-k peak locations from the normalized heatmap with non-maximum suppression.
        Returns list of (x, y, value) in pixel coordinates.
        """
        h, w = heatmap.shape[:2]
        heat = heatmap.copy()
        peaks: List[Tuple[int, int, float]] = []
        for _ in range(k):
            idx = np.argmax(heat)
            val = float(heat.flat[idx])
            if val <= 0:
                break
            y, x = divmod(idx, w)
            peaks.append((x, y, val))
            # Suppress neighborhood
            x0 = max(0, x - suppression_radius)
            x1 = min(w, x + suppression_radius)
            y0 = max(0, y - suppression_radius)
            y1 = min(h, y + suppression_radius)
            heat[y0:y1, x0:x1] = 0
        return peaks

    def analyze_full_video_with_json(self,
                                     video_path: str,
                                     output_image_path: str,
                                     output_json_path: str,
                                     center_lat: float,
                                     center_lng: float,
                                     sample_rate: int = 5,
                                     blur_sigma: float = 20.0,
                                     alpha: float = 0.6,
                                     max_points: int = 50) -> Dict:
        """
        Full-video analysis that accumulates person detections across all sampled frames,
        generates a smooth density heatmap overlay image, and also exports a GeoJSON-like
        payload as a simple JSON list of {lat, lng, intensity} points for the frontend heatmap.

        The pixel-to-geo mapping is approximated around a provided map center.
        """
        try:
            logger.info(f"Full-video crowd density analysis starting: {video_path}")
            rep_frame, person_locations, processed_frames = self.process_video(video_path, sample_rate)
            if rep_frame is None:
                raise ValueError("Could not read any frame from video")

            # Build heatmap from all detections
            heatmap = self.create_density_heatmap(rep_frame.shape, person_locations, blur_sigma)
            colored = self.apply_colormap(heatmap)
            overlay = self.overlay_heatmap_on_frame(rep_frame, colored, alpha)

            # Save visual overlay
            os.makedirs(os.path.dirname(output_image_path), exist_ok=True)
            cv2.imwrite(output_image_path, overlay)

            # Extract top peaks and map to lat/lng
            peaks = self._top_peaks(heatmap, k=max_points)
            if heatmap.max() > 0:
                norm = heatmap / heatmap.max()
            else:
                norm = heatmap

            points: List[Dict[str, float]] = []
            for x, y, v in peaks:
                lat, lng = self._pixel_to_geo(x, y, rep_frame.shape, center_lat, center_lng)
                intensity = float(norm[y, x])
                points.append({
                    "lat": float(lat),
                    "lng": float(lng),
                    "intensity": max(0.0, min(1.0, intensity))
                })

            payload = {
                "data": points,
                "video_path": video_path,
                "processed_frames": processed_frames,
                "analysis_timestamp": datetime.now().isoformat(),
            }

            # Save JSON
            os.makedirs(os.path.dirname(output_json_path), exist_ok=True)
            with open(output_json_path, "w", encoding="utf-8") as f:
                json.dump(payload, f)

            logger.info(f"Full-video analysis complete. Points: {len(points)}")
            return {
                "success": True,
                "output_image_path": output_image_path,
                "output_json_path": output_json_path,
                "points": len(points),
                "processed_frames": processed_frames
            }
        except Exception as e:
            logger.error(f"Full-video analysis error: {e}")
            return {"success": False, "error": str(e)}
