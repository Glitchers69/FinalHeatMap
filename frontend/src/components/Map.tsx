import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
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
  const markersRef = useRef<L.CircleMarker[]>([]);
  const [mapLoaded, setMapLoaded] = useState(false);

  // Initialize map
  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current) return;

    const map = L.map(mapRef.current, {
      center: [28.6129, 77.2295], // India Gate, New Delhi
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
            // Fallback to India Gate, New Delhi
            map.setView([28.6129, 77.2295], 14);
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

  // Update markers when data changes
  useEffect(() => {
    if (!mapInstanceRef.current || !mapLoaded) return;

    const map = mapInstanceRef.current;

    // Clear existing markers
    markersRef.current.forEach(marker => {
      map.removeLayer(marker);
    });
    markersRef.current = [];

    // Add new markers
    data.forEach((point) => {
      const intensity = Math.max(0, Math.min(1, point.intensity));
      const radius = 20 + (intensity * 30);
      const color = getDensityColor(intensity);
      const level = getDensityLevel(intensity);
      
      const marker = L.circleMarker([point.lat, point.lng], {
        radius,
        fillColor: color,
        color: color,
        weight: 2,
        opacity: 0.8,
        fillOpacity: 0.6,
        className: `crowd-marker density-${level} ${level === 'critical' ? 'density-pulse' : ''}`,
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
      markersRef.current.push(marker);
    });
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