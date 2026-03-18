"use client";

import React, { useEffect, useState, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Polyline } from 'react-leaflet';
import { Location, TransportMode } from './TravelForm';
import L from 'leaflet';

interface JourneyMapProps {
  from: Location;
  to: Location;
  mode: TransportMode;
}

export const JourneyMap = ({ from, to, mode }: JourneyMapProps) => {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    delete (L.Icon.Default.prototype as any)._getIconUrl;
    L.Icon.Default.mergeOptions({
      iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.3.1/images/marker-icon-2x.png',
      iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.3.1/images/marker-icon.png',
      shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.3.1/images/marker-shadow.png',
    });
    setIsMounted(true);
  }, []);

  const routePositions = useMemo(() => {
    const points: [number, number][] = [[from.lat, from.lon]];
    const segments = mode === 'walking' ? 50 : mode === 'car' ? 20 : 30;

    for (let i = 1; i < segments; i++) {
      const ratio = i / segments;
      const lat = from.lat + (to.lat - from.lat) * ratio;
      const lon = from.lon + (to.lon - from.lon) * ratio;

      if (mode === 'plane') {
        // Create an arc by adding a "height" offset to the midpoint
        const arcHeight = Math.sin(Math.PI * ratio) * 2.5; 
        points.push([lat + arcHeight, lon]);
      } else if (mode === 'car') {
        // Simulate road segments with medium noise
        const noise = (Math.random() - 0.5) * 0.15;
        points.push([lat + noise, lon + noise]);
      } else if (mode === 'walking') {
        // Simulate organic paths with high noise
        const noise = (Math.random() - 0.5) * 0.05;
        points.push([lat + noise, lon + noise]);
      }
    }
    points.push([to.lat, to.lon]);
    return points;
  }, [from, to, mode]);

  const tileUrl = useMemo(() => {
    switch (mode) {
      case 'car':
        return "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png";
      case 'walking':
        return "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";
      default:
        return "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png";
    }
  }, [mode]);

  if (!isMounted) return (
    <div className="w-full aspect-[16/9] rounded-[2rem] glass-card flex items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <div className="h-8 w-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
        <span className="text-xs font-bold uppercase tracking-widest text-primary/70">Configuration spatiale...</span>
      </div>
    </div>
  );

  const centerLat = (from.lat + to.lat) / 2;
  const centerLon = (from.lon + to.lon) / 2;

  return (
    <div className="relative w-full aspect-[16/9] rounded-[2rem] overflow-hidden glass-card border-white/10">
      <MapContainer
        center={[centerLat, centerLon]}
        zoom={5}
        scrollWheelZoom={false}
        className="h-full w-full z-0"
        key={mode} // Forces re-render of map when mode changes for smooth tile update
      >
        <TileLayer
          attribution='&copy; StellarPath'
          url={tileUrl}
        />
        <Marker position={[from.lat, from.lon]} />
        <Marker position={[to.lat, to.lon]} />
        <Polyline
          positions={routePositions}
          pathOptions={{
            color: mode === 'walking' ? '#46A9FA' : 'hsl(var(--primary))',
            weight: mode === 'walking' ? 3 : 4,
            dashArray: mode === 'plane' ? '12, 12' : 'none',
            lineCap: 'round',
            opacity: 0.9,
            className: mode === 'plane' ? 'route-flow-animation' : ''
          }}
        />
      </MapContainer>
      
      <div className="absolute top-4 left-4 z-10 pointer-events-none">
        <div className="bg-black/40 backdrop-blur-md px-3 py-1 rounded-full border border-white/10 flex items-center gap-2">
          <div className="h-2 w-2 rounded-full bg-accent animate-ping" />
          <span className="text-[10px] font-bold uppercase tracking-widest text-white">
            Mode {mode === 'plane' ? 'Aérien' : mode === 'car' ? 'Routier' : 'Exploration'}
          </span>
        </div>
      </div>
    </div>
  );
};
