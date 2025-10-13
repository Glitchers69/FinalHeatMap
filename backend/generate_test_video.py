#!/usr/bin/env python3
"""
Generate a simple test video with moving circles to simulate people
for testing the crowd density analysis.
"""

import cv2
import numpy as np
import os
from pathlib import Path

def generate_test_video(output_path, duration=10, fps=30, width=640, height=480):
    """
    Generate a test video with more realistic-looking people using simple shapes.
    
    Args:
        output_path: Path to save the video
        duration: Video duration in seconds
        fps: Frames per second
        width: Video width
        height: Video height
    """
    # Create output directory if it doesn't exist
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    
    # Define video writer
    fourcc = cv2.VideoWriter_fourcc(*'mp4v')
    out = cv2.VideoWriter(output_path, fourcc, fps, (width, height))
    
    total_frames = duration * fps
    
    # Define some "people" with more realistic shapes
    people = [
        {'x': 100, 'y': 200, 'dx': 2, 'dy': 1, 'size': 20, 'color': (100, 150, 200)},
        {'x': 300, 'y': 150, 'dx': -1, 'dy': 2, 'size': 18, 'color': (150, 100, 200)},
        {'x': 500, 'y': 300, 'dx': 1, 'dy': -1, 'size': 22, 'color': (200, 100, 150)},
        {'x': 200, 'y': 350, 'dx': 3, 'dy': 0, 'size': 19, 'color': (100, 200, 150)},
        {'x': 400, 'y': 100, 'dx': -2, 'dy': 1, 'size': 21, 'color': (200, 150, 100)},
        {'x': 150, 'y': 400, 'dx': 1, 'dy': -2, 'size': 17, 'color': (150, 200, 100)},
        {'x': 450, 'y': 250, 'dx': 0, 'dy': 2, 'size': 23, 'color': (100, 200, 200)},
        {'x': 350, 'y': 300, 'dx': 1, 'dy': 1, 'size': 16, 'color': (200, 200, 100)},
    ]
    
    for frame_num in range(total_frames):
        # Create background with some texture
        frame = np.full((height, width, 3), (40, 40, 40), dtype=np.uint8)
        
        # Add some background elements (ground, sky)
        cv2.rectangle(frame, (0, height-50), (width, height), (60, 60, 40), -1)  # Ground
        cv2.rectangle(frame, (0, 0), (width, height//3), (80, 120, 160), -1)    # Sky
        
        # Add some static elements
        cv2.rectangle(frame, (50, 50), (width-50, height-50), (70, 70, 70), 2)
        
        # Update and draw people
        for person in people:
            # Update position
            person['x'] += person['dx']
            person['y'] += person['dy']
            
            # Bounce off edges
            if person['x'] <= person['size'] or person['x'] >= width - person['size']:
                person['dx'] *= -1
            if person['y'] <= person['size'] or person['y'] >= height - person['size']:
                person['dy'] *= -1
            
            # Keep within bounds
            person['x'] = max(person['size'], min(width - person['size'], person['x']))
            person['y'] = max(person['size'], min(height - person['size'], person['y']))
            
            # Draw person as a more realistic shape (head + body)
            x, y, size, color = int(person['x']), int(person['y']), person['size'], person['color']
            
            # Body (rectangle)
            body_height = int(size * 1.5)
            body_width = int(size * 0.6)
            cv2.rectangle(frame, 
                         (x - body_width//2, y - body_height//2), 
                         (x + body_width//2, y + body_height//2), 
                         color, -1)
            
            # Head (circle)
            head_radius = int(size * 0.4)
            cv2.circle(frame, (x, y - size//2), head_radius, color, -1)
            
            # Add some details
            cv2.circle(frame, (x - head_radius//3, y - size//2 - 5), 3, (255, 255, 255), -1)  # Eye
            cv2.circle(frame, (x + head_radius//3, y - size//2 - 5), 3, (255, 255, 255), -1)  # Eye
            
            # Arms (simple lines)
            arm_length = int(size * 0.8)
            cv2.line(frame, (x - body_width//2, y), (x - body_width//2 - arm_length//2, y - arm_length//2), color, 3)
            cv2.line(frame, (x + body_width//2, y), (x + body_width//2 + arm_length//2, y - arm_length//2), color, 3)
            
            # Legs
            leg_length = int(size * 0.8)
            cv2.line(frame, (x - body_width//4, y + body_height//2), (x - body_width//4, y + body_height//2 + leg_length), color, 3)
            cv2.line(frame, (x + body_width//4, y + body_height//2), (x + body_width//4, y + body_height//2 + leg_length), color, 3)
        
        # Add frame number
        cv2.putText(frame, f"Frame: {frame_num}", (10, 30), 
                   cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 255), 2)
        
        # Write frame
        out.write(frame)
    
    # Release everything
    out.release()
    print(f"Test video generated: {output_path}")

if __name__ == "__main__":
    # Generate test video
    script_dir = Path(__file__).parent
    video_path = script_dir / 'static' / 'videos' / 'crowd_scene.mp4'
    
    print("Generating test video for crowd density analysis...")
    generate_test_video(str(video_path), duration=15, fps=30)
    print("Done!")
