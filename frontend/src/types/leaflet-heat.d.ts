declare module 'leaflet.heat' {
  import { Layer } from 'leaflet';

  interface HeatLayerOptions {
    radius?: number;
    blur?: number;
    maxZoom?: number;
    max?: number;
    minOpacity?: number;
    gradient?: { [key: number]: string };
  }

  interface HeatLayer extends Layer {
    setLatLngs(latlngs: [number, number, number][]): this;
    addLatLng(latlng: [number, number, number]): this;
    setOptions(options: HeatLayerOptions): this;
  }

  interface HeatLayerStatic {
    new (latlngs: [number, number, number][], options?: HeatLayerOptions): HeatLayer;
  }

  interface LeafletStatic {
    heatLayer: HeatLayerStatic;
  }
}
