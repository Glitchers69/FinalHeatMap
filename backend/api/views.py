import os
import logging
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods
from django.conf import settings
from .crowd_analyzer import CrowdAnalyzer
import json

logger = logging.getLogger(__name__)

# Initialize the crowd analyzer (singleton pattern)
_crowd_analyzer = None

def get_crowd_analyzer():
    """Get or create the crowd analyzer instance."""
    global _crowd_analyzer
    if _crowd_analyzer is None:
        _crowd_analyzer = CrowdAnalyzer()
    return _crowd_analyzer

def hello(_request):
    return JsonResponse({"message": "Hello from Django API"})

@require_http_methods(["GET"])
def get_crowd_data(request):
    """
    Return latest computed crowd density points for the heatmap.
    If a computed JSON exists at static/heatmaps/crowd_density.json, serve it.
    Otherwise, return a small fallback payload so the frontend still renders.
    """
    try:
        json_path = os.path.join(settings.BASE_DIR, 'static', 'heatmaps', 'crowd_density.json')
        heatmap_image_path = os.path.join(settings.BASE_DIR, 'static', 'heatmaps', 'crowd_density_overlay.jpg')

        if os.path.exists(json_path):
            with open(json_path, 'r', encoding='utf-8') as f:
                payload = json.load(f)
            # Add URL to the latest overlay image if present
            payload['heatmap_url'] = '/static/heatmaps/crowd_density_overlay.jpg' if os.path.exists(heatmap_image_path) else None
            payload['source'] = 'computed_json'
            return JsonResponse(payload)

        # Fallback minimal payload (kept small)
        fallback = {
            "data": [
                {"lat": 13.1251, "lng": 77.5906, "intensity": 0.6},
                {"lat": 13.0169, "lng": 77.6113, "intensity": 0.7}
            ],
            "source": "fallback",
            "message": "No computed JSON found. Run /api/process_crowd_density/",
        }
        return JsonResponse(fallback)

    except Exception as e:
        logger.error(f"Error in get_crowd_data: {e}")
        return JsonResponse({"error": f"Failed to get crowd data: {str(e)}"}, status=500)

@csrf_exempt
@require_http_methods(["GET", "POST"])
def process_crowd_density(request):
    """
    Process crowd density analysis from a video file.
    
    Expected video file should be at: static/videos/crowd_scene.mp4
    Outputs:
      - static/heatmaps/crowd_density_overlay.jpg (visual)
      - static/heatmaps/crowd_density.json (lat/lng/intensity points)
    """
    try:
        # Define file paths
        video_path = os.path.join(settings.BASE_DIR, 'static', 'videos', 'crowd_scene.mp4')
        output_image_path = os.path.join(settings.BASE_DIR, 'static', 'heatmaps', 'crowd_density_overlay.jpg')
        output_json_path = os.path.join(settings.BASE_DIR, 'static', 'heatmaps', 'crowd_density.json')
        
        # Check if video file exists
        if not os.path.exists(video_path):
            return JsonResponse({
                "success": False,
                "error": f"Video file not found at {video_path}",
                "expected_path": video_path
            }, status=404)
        
        # Get parameters from request
        if request.method == "POST":
            try:
                data = json.loads(request.body)
                sample_rate = data.get('sample_rate', 5)
                blur_sigma = data.get('blur_sigma', 20.0)
                alpha = data.get('alpha', 0.6)
                # Optional: map center hints for pixel->geo mapping
                center_lat = float(data.get('center_lat', 13.1251))
                center_lng = float(data.get('center_lng', 77.5906))
            except (json.JSONDecodeError, TypeError):
                # Use defaults if JSON parsing fails
                sample_rate = 5
                blur_sigma = 20.0
                alpha = 0.6
                center_lat = 13.1251
                center_lng = 77.5906
        else:
            # GET request with query parameters
            sample_rate = int(request.GET.get('sample_rate', 5))
            blur_sigma = float(request.GET.get('blur_sigma', 20.0))
            alpha = float(request.GET.get('alpha', 0.6))
            center_lat = float(request.GET.get('center_lat', 13.1251))
            center_lng = float(request.GET.get('center_lng', 77.5906))
        
        logger.info(f"Starting crowd density analysis with sample_rate={sample_rate}, blur_sigma={blur_sigma}, alpha={alpha}")
        
        # Get the crowd analyzer and run analysis
        analyzer = get_crowd_analyzer()
        
        if analyzer.model is None:
            return JsonResponse({
                "success": False,
                "error": "YOLOv8 model failed to load. Please check the model file.",
                "model_path": analyzer.model_path
            }, status=500)
        
        # Run the full-video analysis that outputs both overlay and JSON
        result = analyzer.analyze_full_video_with_json(
            video_path=video_path,
            output_image_path=output_image_path,
            output_json_path=output_json_path,
            center_lat=center_lat,
            center_lng=center_lng,
            sample_rate=sample_rate,
            blur_sigma=blur_sigma,
            alpha=alpha
        )
        
        if result.get("success"):
            # Attach URLs for frontend
            result["heatmap_url"] = "/static/heatmaps/crowd_density_overlay.jpg"
            result["json_url"] = "/static/heatmaps/crowd_density.json"
            result["message"] = "Crowd density analysis completed successfully"
            
            logger.info(f"Analysis completed: {result['person_count']} persons detected")
        else:
            logger.error(f"Analysis failed: {result.get('error', 'Unknown error')}")
        
        return JsonResponse(result, status=200 if result["success"] else 500)
        
    except Exception as e:
        logger.error(f"Unexpected error in process_crowd_density: {e}")
        return JsonResponse({
            "success": False,
            "error": f"Internal server error: {str(e)}"
        }, status=500)

@require_http_methods(["GET"])
def get_analysis_status(request):
    """
    Get the status of the crowd analyzer and available files.
    """
    try:
        video_path = os.path.join(settings.BASE_DIR, 'static', 'videos', 'crowd_scene.mp4')
        heatmap_path = os.path.join(settings.BASE_DIR, 'static', 'heatmaps', 'crowd_density_overlay.jpg')
        
        analyzer = get_crowd_analyzer()
        
        status = {
            "model_loaded": analyzer.model is not None,
            "model_path": analyzer.model_path,
            "video_exists": os.path.exists(video_path),
            "video_path": video_path,
            "heatmap_exists": os.path.exists(heatmap_path),
            "heatmap_path": heatmap_path,
            "heatmap_url": f"/static/heatmaps/crowd_density_overlay.jpg" if os.path.exists(heatmap_path) else None
        }
        
        return JsonResponse(status)
        
    except Exception as e:
        logger.error(f"Error getting analysis status: {e}")
        return JsonResponse({
            "error": f"Failed to get status: {str(e)}"
        }, status=500)
