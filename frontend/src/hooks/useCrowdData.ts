import { useState, useEffect, useCallback } from 'react';
import { CrowdDataPoint, CrowdResponse } from '@/types/crowd';
import { useToast } from '@/hooks/use-toast';

// Fallback data for Bengaluru area
const FALLBACK_DATA: CrowdDataPoint[] = [
  { lat: 13.1251, lng: 77.5906, intensity: 0.8, location: "Central Bengaluru" },
  { lat: 12.8456, lng: 77.6603, intensity: 0.6, location: "Electronic City" },
  { lat: 12.9716, lng: 77.5946, intensity: 0.7, location: "MG Road, Bengaluru" },
  { lat: 13.0049, lng: 77.5763, intensity: 0.5, location: "Cubbon Park" },
  { lat: 13.0225, lng: 77.5513, intensity: 0.9, location: "Kempegowda Bus Station" },
  { lat: 13.0359, lng: 77.5970, intensity: 0.6, location: "Indiranagar" },
  { lat: 13.0067, lng: 77.5611, intensity: 0.4, location: "Lalbagh Botanical Garden" },
  { lat: 13.0169, lng: 77.6113, intensity: 0.7, location: "Commercial Street" },
];

const API_ENDPOINT = 'http://localhost:8000/api/crowd-data/';
const REFRESH_INTERVAL = 30000; // 30 seconds

export const useCrowdData = () => {
  const [data, setData] = useState<CrowdDataPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const { toast } = useToast();

  const fetchCrowdData = useCallback(async () => {
    try {
      console.log('Fetching crowd data from:', API_ENDPOINT);
      const response = await fetch(API_ENDPOINT);
      
      console.log('Response status:', response.status);
      console.log('Response ok:', response.ok);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result: CrowdResponse = await response.json();
      console.log('API response:', result);

      if (!result.data || !Array.isArray(result.data)) {
        throw new Error('Invalid data format from API');
      }

      setData(result.data);
      setError(null);
      setLastUpdated(new Date());
      
    } catch (err) {
      console.error('Failed to fetch crowd data:', err);
      const errorMessage = err instanceof Error ? err.message : 'Unknown error occurred';
      
      console.log('Setting error state:', errorMessage);
      
      // Use fallback data on error
      setData(FALLBACK_DATA);
      setError(errorMessage);
      setLastUpdated(new Date());
      
      // Show non-blocking error toast
      toast({
        title: "API Connection Issue",
        description: "Using sample data. Check console for details.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    // Initial fetch
    fetchCrowdData();

    // Set up interval for auto-refresh
    const interval = setInterval(fetchCrowdData, REFRESH_INTERVAL);

    return () => clearInterval(interval);
  }, [fetchCrowdData]);

  return {
    data,
    loading,
    error,
    lastUpdated,
    refetch: fetchCrowdData,
  };
};