export interface CrowdDataPoint {
  lat: number;
  lng: number;
  intensity: number;
  location: string;
}

export interface CrowdResponse {
  data: CrowdDataPoint[];
}

export interface MapBounds {
  north: number;
  south: number;
  east: number;
  west: number;
}

export type DensityLevel = 'low' | 'medium' | 'high' | 'critical';

export interface DensityConfig {
  level: DensityLevel;
  color: string;
  label: string;
  threshold: number;
}