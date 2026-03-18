"use client";

import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Polyline } from 'react-leaflet';
import { Location } from './TravelForm';
import L from 'leaflet';

interface JourneyMapProps {
  from: Location;
  to: Location;
}

export const JourneyMap = ({ from, to }: JourneyMapProps) => {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    // Fix default marker icon issue in Leaflet + Next.js
    // @ts-ignore
    delete L.Icon.Default.prototype._getIconUrl;
    L.Icon.Default.mergeOptions({
      iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.3.1/images/marker-icon-2x.png',
      iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.3.1/images/marker-icon.png',
      shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.3.1/images/marker-shadow.png',
    });
    setIsMounted(true);
  }, []);

  if (!isMounted) return (
    <div className="w-full aspect-[16/9] rounded-[2rem] glass-card flex items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <div className="h-8 w-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
        <span className="text-xs font-bold uppercase tracking-widest text-primary/70">Initialisation du système orbital...</span>
      </div>
    </div>
  );

  const centerLat = (from.lat + to.lat) / 2;
  const centerLon = (from.lon + to.lon) / 2;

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
        className="h-full w-full z-0"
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
            weight: 4,
            dashArray: '12, 12',
            lineCap: 'round',
            opacity: 0.9,
            className: 'route-flow-animation'
          }}
        />
      </MapContainer>
      
      {/* HUD Overlay */}
      <div className="absolute top-4 left-4 z-10 pointer-events-none">
        <div className="bg-black/40 backdrop-blur-md px-3 py-1 rounded-full border border-white/10">
          <span className="text-[10px] font-bold uppercase tracking-widest text-primary">
            Route active : {from.name} &rarr; {to.name}
          </span>
        </div>
      </div>
    </div>
  );
};
