import { useRef, useCallback } from 'react';
import L from 'leaflet';
import { motion } from 'framer-motion';
import { Map } from '@/components/Map';
import { SearchBar } from '@/components/SearchBar';
import { CrowdLegend } from '@/components/CrowdLegend';
import { LocationButton } from '@/components/LocationButton';
import { StatusIndicator } from '@/components/StatusIndicator';
import { AppTitle } from '@/components/AppTitle';
import { useCrowdData } from '@/hooks/useCrowdData';

const Index = () => {
  const { data, loading, error, lastUpdated } = useCrowdData();
  const mapInstanceRef = useRef<L.Map | null>(null);

  const handleLocationFound = useCallback((lat: number, lng: number) => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.setView([lat, lng], 16);
    }
  }, []);

  const handleSearch = useCallback((query: string) => {
    console.log('Searching for:', query);
    // In a real implementation, this would:
    // 1. Use a geocoding service (like Nominatim or Google Places)
    // 2. Find matching locations
    // 3. Center the map on the result
    // 4. Show a popup with the location info
    
    // For now, let's search within our existing crowd data
    const foundLocation = data.find(point => 
      point.location.toLowerCase().includes(query.toLowerCase())
    );
    
    if (foundLocation && mapInstanceRef.current) {
      mapInstanceRef.current.setView([foundLocation.lat, foundLocation.lng], 17);
      
      // Find and open the popup for this location
      setTimeout(() => {
        const marker = (mapInstanceRef.current as any)._layers;
        Object.values(marker).forEach((layer: any) => {
          if (layer._latlng && 
              Math.abs(layer._latlng.lat - foundLocation.lat) < 0.001 &&
              Math.abs(layer._latlng.lng - foundLocation.lng) < 0.001) {
            layer.openPopup();
          }
        });
      }, 500);
    }
  }, [data]);

  return (
    <div className="relative w-full h-screen overflow-hidden bg-background">
      {/* Map Layer */}
      <Map data={data} loading={loading} />
      
      {/* UI Overlay Container */}
      <div className="absolute inset-0 map-overlay-container z-10">
        {/* Top Bar */}
        <div className="absolute top-4 left-4 right-4 flex items-start justify-between gap-4">
          {/* App Title - Top Left */}
          <AppTitle />
          
          {/* Search Bar - Top Center */}
          <div className="flex-1 flex justify-center">
            <SearchBar onSearch={handleSearch} />
          </div>
          
          {/* Status Indicator - Top Right */}
          <StatusIndicator 
            isLive={!error} 
            lastUpdated={lastUpdated} 
          />
        </div>
        
        {/* Bottom Left: Crowd Legend */}
        <div className="absolute bottom-6 left-4">
          <CrowdLegend />
        </div>

        {/* Bottom Right: Location Button (offset left of Leaflet zoom controls) */}
        <div className="absolute bottom-6 right-20">
          <LocationButton onLocationFound={handleLocationFound} />
        </div>
      </div>

      {/* Error Banner - Only show if there's an error */}
      {error && (
        <motion.div
          className="absolute top-20 left-4 right-4 z-20"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          <div className="glass-overlay p-3 bg-gradient-to-r from-destructive/10 to-destructive/5 border border-destructive/20">
            <p className="text-sm text-foreground">
              <span className="font-medium">API Connection Issue:</span> Using sample data. 
              <span className="text-muted-foreground ml-1">Check console for details.</span>
            </p>
          </div>
        </motion.div>
      )}

      {/* Loading Overlay - Initial load only */}
      {loading && data.length === 0 && (
        <motion.div
          className="absolute inset-0 bg-background/90 backdrop-blur-sm flex items-center justify-center z-50"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
        >
          <div className="glass-overlay p-8 text-center max-w-sm">
            <motion.div
              className="w-12 h-12 mx-auto mb-4 rounded-full border-4 border-primary/20 border-t-primary"
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
            />
            <h2 className="text-lg font-semibold text-foreground mb-2">
              Loading CrowdFlow
            </h2>
            <p className="text-sm text-muted-foreground">
              Fetching live crowd density data...
            </p>
          </div>
        </motion.div>
      )}
    </div>
  );
};

export default Index;