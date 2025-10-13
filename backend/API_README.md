# Crowd Density Analysis API

This Django backend provides crowd density analysis using YOLOv8 person detection and OpenCV for heatmap generation.

## Features

- **Person Detection**: Uses YOLOv8 (nano model) for efficient person detection
- **Heatmap Generation**: Creates density heatmaps with Gaussian blur and color mapping
- **Video Processing**: Processes video files frame by frame with configurable sampling
- **RESTful API**: Simple HTTP endpoints for analysis and status checking
- **Error Handling**: Comprehensive error handling and logging

## Setup

### 1. Install Dependencies

```bash
pip install -r requirements.txt
```

### 2. Download YOLOv8 Model

The YOLOv8 model will be automatically downloaded on first use. The nano model (`yolov8n.pt`) is used by default for speed.

### 3. Prepare Video File

Place your video file at:
```
static/videos/crowd_scene.mp4
```

### 4. Generate Test Video (Optional)

```bash
python generate_test_video.py
```

This creates a simple test video with moving circles to simulate people.

## API Endpoints

### 1. Process Crowd Density

**Endpoint**: `POST/GET /api/process_crowd_density/`

Processes a video file and generates a crowd density heatmap.

**Parameters** (optional):
- `sample_rate` (int): Process every nth frame (default: 5)
- `blur_sigma` (float): Gaussian blur sigma (default: 20.0)
- `alpha` (float): Heatmap transparency (default: 0.6)

**Example Request**:
```bash
curl -X POST http://localhost:8000/api/process_crowd_density/ \
  -H "Content-Type: application/json" \
  -d '{"sample_rate": 3, "blur_sigma": 25.0, "alpha": 0.7}'
```

**Example Response**:
```json
{
  "success": true,
  "heatmap_url": "/static/heatmaps/crowd_density_overlay.jpg",
  "person_count": 45,
  "max_density": 0.85,
  "avg_density": 0.23,
  "analysis_timestamp": "2024-01-15T10:30:00",
  "message": "Crowd density analysis completed successfully"
}
```

### 2. Get Analysis Status

**Endpoint**: `GET /api/analysis_status/`

Returns the current status of the analysis system.

**Example Response**:
```json
{
  "model_loaded": true,
  "model_path": "yolov8n.pt",
  "video_exists": true,
  "video_path": "/path/to/static/videos/crowd_scene.mp4",
  "heatmap_exists": true,
  "heatmap_path": "/path/to/static/heatmaps/crowd_density_overlay.jpg",
  "heatmap_url": "/static/heatmaps/crowd_density_overlay.jpg"
}
```

### 3. Hello World

**Endpoint**: `GET /api/hello/`

Simple health check endpoint.

## Management Commands

### Test Analysis

```bash
python manage.py test_crowd_analysis
```

Optional parameters:
- `--video-path`: Path to video file
- `--output-path`: Path to save output
- `--sample-rate`: Frame sampling rate

## File Structure

```
backend/
├── api/
│   ├── crowd_analyzer.py      # Main analysis logic
│   ├── views.py               # API endpoints
│   ├── urls.py                # URL routing
│   └── management/
│       └── commands/
│           └── test_crowd_analysis.py
├── static/
│   ├── videos/                # Input video files
│   └── heatmaps/              # Generated heatmaps
├── generate_test_video.py     # Test video generator
└── requirements.txt           # Dependencies
```

## Configuration

### Model Settings

The YOLOv8 model can be configured in `crowd_analyzer.py`:

```python
analyzer = CrowdAnalyzer(model_path="yolov8n.pt")  # nano (fastest)
analyzer = CrowdAnalyzer(model_path="yolov8s.pt")  # small
analyzer = CrowdAnalyzer(model_path="yolov8m.pt")  # medium
```

### Analysis Parameters

- **sample_rate**: Higher values = faster processing, lower accuracy
- **blur_sigma**: Higher values = smoother heatmaps
- **alpha**: Higher values = more opaque heatmap overlay

## Error Handling

The API returns appropriate HTTP status codes:

- `200`: Success
- `404`: Video file not found
- `500`: Server error (model loading, processing errors)

All errors include descriptive messages in the JSON response.

## Performance Notes

- **Model Loading**: YOLOv8 model is loaded once and cached
- **Memory Usage**: Processes videos frame by frame to minimize memory usage
- **Processing Time**: Depends on video length, sample rate, and system performance
- **Output Size**: Heatmap images are saved as JPEG for efficiency

## Troubleshooting

### Common Issues

1. **Model Loading Failed**
   - Check internet connection (model downloads on first use)
   - Verify ultralytics installation

2. **Video Not Found**
   - Ensure video file exists at `static/videos/crowd_scene.mp4`
   - Check file permissions

3. **No Persons Detected**
   - Verify video contains people
   - Try adjusting confidence threshold in `crowd_analyzer.py`
   - Check video quality and lighting

4. **Memory Issues**
   - Increase sample_rate to process fewer frames
   - Use smaller video files
   - Consider using YOLOv8n (nano) model

### Logging

Enable detailed logging by setting Django's LOGGING configuration:

```python
LOGGING = {
    'version': 1,
    'disable_existing_loggers': False,
    'handlers': {
        'console': {
            'class': 'logging.StreamHandler',
        },
    },
    'loggers': {
        'api': {
            'handlers': ['console'],
            'level': 'DEBUG',
        },
    },
}
```

## Development

### Adding New Features

1. **Custom Detection Models**: Modify `CrowdAnalyzer.load_model()`
2. **Different Colormaps**: Update `apply_colormap()` method
3. **Real-time Processing**: Implement WebSocket endpoints
4. **Batch Processing**: Add queue-based processing

### Testing

```bash
# Run Django tests
python manage.py test

# Test crowd analysis
python manage.py test_crowd_analysis

# Generate test video
python generate_test_video.py
```
