import { useState, useEffect, useCallback } from 'react';
import { CrowdDataPoint, CrowdResponse } from '@/types/crowd';
import { useToast } from '@/hooks/use-toast';

// Fallback data for popular locations in India (Delhi & Mumbai)
const FALLBACK_DATA: CrowdDataPoint[] = [
  { lat: 28.6129, lng: 77.2295, intensity: 0.8, location: "India Gate, New Delhi" },
  { lat: 28.6562, lng: 77.2410, intensity: 0.6, location: "Red Fort, New Delhi" },
  { lat: 28.5245, lng: 77.1855, intensity: 0.5, location: "Qutub Minar, New Delhi" },
  { lat: 28.6139, lng: 77.2090, intensity: 0.7, location: "Connaught Place, New Delhi" },
  { lat: 19.0760, lng: 72.8777, intensity: 0.6, location: "Mumbai City Center" },
  { lat: 18.9218, lng: 72.8347, intensity: 0.7, location: "Gateway of India, Mumbai" },
  { lat: 19.0176, lng: 72.8562, intensity: 0.4, location: "Dadar, Mumbai" },
  { lat: 12.9716, lng: 77.5946, intensity: 0.5, location: "MG Road, Bengaluru" },
];

const API_ENDPOINT = '/api/crowd-data/';
const REFRESH_INTERVAL = 30000; // 30 seconds

export const useCrowdData = () => {
  const [data, setData] = useState<CrowdDataPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const { toast } = useToast();

  const fetchCrowdData = useCallback(async () => {
    try {
      const response = await fetch(API_ENDPOINT);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const rawText = await response.text();
      console.log('Raw API response:', rawText);

      let result: CrowdResponse;
      try {
        result = JSON.parse(rawText);
      } catch (parseError) {
        console.error('JSON parse error:', parseError);
        throw new Error('Invalid JSON response from server');
      }

      if (!result.data || !Array.isArray(result.data)) {
        throw new Error('Invalid data format from API');
      }

      setData(result.data);
      setError(null);
      setLastUpdated(new Date());
      
    } catch (err) {
      console.error('Failed to fetch crowd data:', err);
      const errorMessage = err instanceof Error ? err.message : 'Unknown error occurred';
      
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