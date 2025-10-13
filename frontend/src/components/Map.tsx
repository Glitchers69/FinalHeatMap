import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet.heat';
import { motion } from 'framer-motion';
import { CrowdDataPoint, DensityLevel } from '@/types/crowd';

// Fix Leaflet default markers
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

interface MapProps {
  data: CrowdDataPoint[];
  loading: boolean;
  onLocationSearch?: (location: string) => void;
}

const DENSITY_CONFIGS = {
  low: { color: '#3b82f6', threshold: 0.3 }, // Blue
  medium: { color: '#eab308', threshold: 0.5 }, // Yellow  
  high: { color: '#f97316', threshold: 0.7 }, // Orange
  critical: { color: '#ef4444', threshold: 1.0 }, // Red
};

const getDensityLevel = (intensity: number): DensityLevel => {
  if (intensity <= 0.3) return 'low';
  if (intensity <= 0.5) return 'medium';
  if (intensity <= 0.7) return 'high';
  return 'critical';
};

const getDensityColor = (intensity: number): string => {
  const level = getDensityLevel(intensity);
  return DENSITY_CONFIGS[level].color;
};

export const Map: React.FC<MapProps> = ({ data, loading }) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const heatmapLayerRef = useRef<L.HeatLayer | null>(null);
  const [mapLoaded, setMapLoaded] = useState(false);

  // Initialize map
  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current) return;

    const map = L.map(mapRef.current, {
      center: [13.1251, 77.5906], // Bengaluru area coordinates
      zoom: 14,
      zoomControl: false, // We'll add custom zoom controls
      attributionControl: false,
    });

    // Add Carto light tiles
    L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
      subdomains: 'abcd',
      maxZoom: 20,
    }).addTo(map);

    // Add custom zoom control in bottom-right
    const zoomControl = L.control.zoom({
      position: 'bottomright'
    });
    zoomControl.addTo(map);

    mapInstanceRef.current = map;
    setMapLoaded(true);

    // Expose global functions for testing
    (window as any).searchLocation = (term: string) => {
      console.log('Searching for:', term);
      // This would integrate with a geocoding service
    };

    (window as any).centerToLocation = () => {
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            const { latitude, longitude } = position.coords;
            map.setView([latitude, longitude], 16);
          },
          () => {
            // Fallback to Bengaluru area
            map.setView([13.1251, 77.5906], 14);
          }
        );
      }
    };

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Update heatmap when data changes
  useEffect(() => {
    if (!mapInstanceRef.current || !mapLoaded) return;

    const map = mapInstanceRef.current;

    // Remove existing heatmap layer
    if (heatmapLayerRef.current) {
      map.removeLayer(heatmapLayerRef.current);
    }

    if (data.length > 0) {
      // Expand each point into a small Gaussian-like kernel to spread coverage
      // Offsets are in degrees (~0.001 deg ≈ 111m lat). We keep them small to avoid distortion.
      const kernelOffsets: Array<{ dLat: number; dLng: number; weight: number }> = [
        { dLat: 0.0000, dLng: 0.0000, weight: 1.00 },
        { dLat: 0.0005, dLng: 0.0000, weight: 0.50 },
        { dLat: -0.0005, dLng: 0.0000, weight: 0.50 },
        { dLat: 0.0000, dLng: 0.0005, weight: 0.50 },
        { dLat: 0.0000, dLng: -0.0005, weight: 0.50 },
      ];

      // Convert data to heatmap format with smoothing kernel: [lat, lng, intensity]
      const heatmapData: [number, number, number][] = [];
      data.forEach((point) => {
        const base = Math.max(0, Math.min(1, point.intensity));
        kernelOffsets.forEach(({ dLat, dLng, weight }) => {
          heatmapData.push([
            point.lat + dLat,
            point.lng + dLng,
            // Slightly scale down intensity overall for a less intense look
            Math.max(0, Math.min(1, base * weight * 0.7))
          ]);
        });
      });

      // Create heatmap layer with larger radius and higher blur for smoother look
      const heatmapLayer = (L as any).heatLayer(heatmapData, {
        radius: 30,           // Smaller radius for a tighter footprint
        blur: 20,             // Reduced blur to avoid over-spread
        maxZoom: 17,          // Maximum zoom level
        max: 1.0,             // Maximum intensity value
        minOpacity: 0.5,      // A bit higher to keep spots readable without overwhelming
        gradient: {           // Smooth multi-stop gradient
          0.0: '#2b6cb0',     // Deep blue
          0.15: '#4299e1',    // Blue
          0.35: '#48bb78',    // Green
          0.55: '#f6e05e',    // Yellow
          0.75: '#ed8936',    // Orange
          1.0: '#e53e3e'      // Red
        }
      });

      heatmapLayer.addTo(map);
      heatmapLayerRef.current = heatmapLayer;

      // Add individual markers for popup information
      data.forEach((point) => {
        const intensity = Math.max(0, Math.min(1, point.intensity));
        const color = getDensityColor(intensity);
        const level = getDensityLevel(intensity);
        
        // Create invisible markers for popups
        const marker = L.circleMarker([point.lat, point.lng], {
          radius: 0, // Invisible
          opacity: 0,
          fillOpacity: 0,
          className: `heatmap-popup-trigger density-${level}`,
        });

        // Add popup with location info
        const percentage = Math.round(intensity * 100);
        marker.bindPopup(`
          <div class="text-center">
            <h3 class="font-semibold text-base mb-1">${point.location}</h3>
            <p class="text-sm text-muted-foreground">Crowd Level: <span class="font-medium">${percentage}%</span></p>
            <div class="mt-2 w-4 h-4 rounded-full mx-auto" style="background-color: ${color}"></div>
          </div>
        `);

        marker.addTo(map);
      });
    }
  }, [data, mapLoaded]);

  return (
    <motion.div
      className="relative w-full h-full"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
    >
      <div 
        ref={mapRef} 
        className="w-full h-full relative z-0"
        style={{ minHeight: '100vh' }}
      />
      
      {loading && (
        <motion.div
          className="absolute inset-0 bg-background/80 backdrop-blur-sm flex items-center justify-center z-50"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div className="glass-overlay p-6 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-3"></div>
            <p className="text-sm text-muted-foreground">Loading crowd data...</p>
          </div>
        </motion.div>
      )}
    </motion.div>
  );
};