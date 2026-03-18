
"use client";

import React, { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import 'leaflet/dist/leaflet.css';
import { Location } from './TravelForm';

// Dynamic import for Leaflet to avoid SSR issues
const MapContainer = dynamic(() => import('react-leaflet').then(mod => mod.MapContainer), { ssr: false });
const TileLayer = dynamic(() => import('react-leaflet').then(mod => mod.TileLayer), { ssr: false });
const Marker = dynamic(() => import('react-leaflet').then(mod => mod.Marker), { ssr: false });
const Polyline = dynamic(() => import('react-leaflet').then(mod => mod.Polyline), { ssr: false });

interface JourneyMapProps {
  from: Location;
  to: Location;
}

export const JourneyMap = ({ from, to }: JourneyMapProps) => {
  const [L, setL] = useState<any>(null);

  useEffect(() => {
    import('leaflet').then((leaflet) => {
      // Fix default marker icon issue in Leaflet + Next.js
      delete (leaflet.Icon.Default.prototype as any)._getIconUrl;
      leaflet.Icon.Default.mergeOptions({
        iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.3.1/images/marker-icon-2x.png',
        iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.3.1/images/marker-icon.png',
        shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.3.1/images/marker-shadow.png',
      });
      setL(leaflet);
    });
  }, []);

  if (!L) return <div className="w-full aspect-[16/9] rounded-[2rem] glass-card flex items-center justify-center">Initialisation du système orbital...</div>;

  const centerLat = (from.lat + to.lat) / 2;
  const centerLon = (from.lon + to.lon) / 2;

  // Simple route calculation
  const routePositions: [number, number][] = [
    [from.lat, from.lon],
    [to.lat, to.lon],
  ];

  return (
    <div className="relative w-full aspect-[16/9] rounded-[2rem] overflow-hidden glass-card border-white/10">
      <MapContainer
        center={[centerLat, centerLon]}
        zoom={4}
        scrollWheelZoom={false}
        className="z-0"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        />
        <Marker position={[from.lat, from.lon]} />
        <Marker position={[to.lat, to.lon]} />
        <Polyline
          positions={routePositions}
          pathOptions={{
            color: 'hsl(var(--primary))',
            weight: 3,
            dashArray: '10, 10',
            lineCap: 'round',
            opacity: 0.8
          }}
        />
      </MapContainer>
      
      {/* HUD Overlay */}
      <div className="absolute top-4 left-4 z-10 pointer-events-none">
        <div className="bg-black/40 backdrop-blur-md px-3 py-1 rounded-full border border-white/10">
          <span className="text-[10px] font-bold uppercase tracking-widest text-primary">
            Route active : {from.lat.toFixed(2)}N, {from.lon.toFixed(2)}E &rarr; {to.lat.toFixed(2)}N, {to.lon.toFixed(2)}E
          </span>
        </div>
      </div>
    </div>
  );
};
