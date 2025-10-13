from django.core.management.base import BaseCommand
from django.conf import settings
import os
from api.crowd_analyzer import CrowdAnalyzer


class Command(BaseCommand):
    help = 'Test crowd density analysis with a sample video'

    def add_arguments(self, parser):
        parser.add_argument(
            '--video-path',
            type=str,
            default=os.path.join(settings.BASE_DIR, 'static', 'videos', 'crowd_scene.mp4'),
            help='Path to the video file to analyze'
        )
        parser.add_argument(
            '--output-path',
            type=str,
            default=os.path.join(settings.BASE_DIR, 'static', 'heatmaps', 'test_crowd_density.jpg'),
            help='Path to save the output heatmap'
        )
        parser.add_argument(
            '--sample-rate',
            type=int,
            default=5,
            help='Frame sampling rate (process every nth frame)'
        )

    def handle(self, *args, **options):
        video_path = options['video_path']
        output_path = options['output_path']
        sample_rate = options['sample_rate']

        self.stdout.write(f"Testing crowd density analysis...")
        self.stdout.write(f"Video: {video_path}")
        self.stdout.write(f"Output: {output_path}")
        self.stdout.write(f"Sample rate: {sample_rate}")

        # Check if video exists
        if not os.path.exists(video_path):
            self.stdout.write(
                self.style.ERROR(f"Video file not found: {video_path}")
            )
            self.stdout.write(
                self.style.WARNING(
                    "Please place a video file at static/videos/crowd_scene.mp4"
                )
            )
            return

        try:
            # Initialize analyzer
            analyzer = CrowdAnalyzer()
            
            if analyzer.model is None:
                self.stdout.write(
                    self.style.ERROR("Failed to load YOLOv8 model")
                )
                return

            self.stdout.write("Model loaded successfully")

            # Run analysis
            result = analyzer.analyze_crowd_density(
                video_path=video_path,
                output_path=output_path,
                sample_rate=sample_rate
            )

            if result['success']:
                self.stdout.write(
                    self.style.SUCCESS(
                        f"Analysis completed successfully!\n"
                        f"Persons detected: {result['person_count']}\n"
                        f"Max density: {result['max_density']:.3f}\n"
                        f"Avg density: {result['avg_density']:.3f}\n"
                        f"Output saved to: {output_path}"
                    )
                )
            else:
                self.stdout.write(
                    self.style.ERROR(f"Analysis failed: {result.get('error', 'Unknown error')}")
                )

        except Exception as e:
            self.stdout.write(
                self.style.ERROR(f"Error during analysis: {e}")
            )
