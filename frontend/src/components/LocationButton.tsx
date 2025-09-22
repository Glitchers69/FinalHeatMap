import { useState } from 'react';
import { Crosshair, Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';

interface LocationButtonProps {
  onLocationFound?: (lat: number, lng: number) => void;
}

export const LocationButton: React.FC<LocationButtonProps> = ({ onLocationFound }) => {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleLocateMe = async () => {
    if (!navigator.geolocation) {
      toast({
        title: "Geolocation not supported",
        description: "Your browser doesn't support location services.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);

    const options = {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 60000, // 1 minute
    };

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        if (onLocationFound) {
          onLocationFound(latitude, longitude);
        }
        toast({
          title: "Location found",
          description: "Centered map to your current location.",
        });
        setLoading(false);
      },
      (error) => {
        console.error('Geolocation error:', error);
        
        // Fallback to India Gate, New Delhi
        const fallbackLat = 28.6129;
        const fallbackLng = 77.2295;
        
        if (onLocationFound) {
          onLocationFound(fallbackLat, fallbackLng);
        }
        
        toast({
          title: "Location unavailable",
          description: "Centered to India Gate (New Delhi) as fallback.",
          variant: "destructive",
        });
        setLoading(false);
      },
      options
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.3, delay: 0.4 }}
    >
      <Button
        onClick={handleLocateMe}
        disabled={loading}
        size="icon"
        className="w-12 h-12 rounded-full shadow-float hover:shadow-xl transition-all duration-300 bg-primary text-primary-foreground hover:bg-primary/90"
      >
        {loading ? (
          <Loader2 className="h-5 w-5 animate-spin" />
        ) : (
          <Crosshair className="h-5 w-5" />
        )}
      </Button>
    </motion.div>
  );
};