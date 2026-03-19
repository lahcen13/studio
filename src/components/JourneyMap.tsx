
"use client";

import React, { useEffect, useState, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Polyline, useMap } from 'react-leaflet';
import { Location, TransportMode } from './TravelForm';
import L from 'leaflet';

interface MapStep {
  from: Location;
  to: Location;
  mode: TransportMode;
  path?: [number, number][] | null;
  completed?: boolean;
  hidden?: boolean;
  color?: string;
}

interface JourneyMapProps {
  steps?: MapStep[];
  from?: Location;
  to?: Location;
  mode?: TransportMode;
  customPath?: [number, number][] | null;
}

function ChangeView({ bounds }: { bounds: L.LatLngBoundsExpression }) {
  const map = useMap();
  useEffect(() => {
    if (bounds) {
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 12 });
    }
  }, [bounds, map]);
  return null;
}

export const JourneyMap = ({ steps, from, to, mode, customPath }: JourneyMapProps) => {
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

  const allSteps = useMemo(() => {
    if (steps && steps.length > 0) return steps;
    if (from && to && mode) {
      return [{ from, to, mode, path: customPath, completed: false, hidden: false, color: '#4A26DE' }];
    }
    return [];
  }, [steps, from, to, mode, customPath]);

  const visibleSteps = useMemo(() => allSteps.filter(s => !s.hidden), [allSteps]);

  const segments = useMemo(() => {
    return visibleSteps.map(step => {
      // Si un chemin précis (OSRM) est disponible, on l'utilise
      if (step.path && step.path.length > 0) {
        return step.path;
      }

      // Sinon, on génère un tracé par défaut (arc pour avion, droite pour le reste)
      const points: [number, number][] = [[step.from.lat, step.from.lon]];
      const resolution = 40;

      for (let i = 1; i < resolution; i++) {
        const ratio = i / resolution;
        const lat = step.from.lat + (step.to.lat - step.from.lat) * ratio;
        const lon = step.from.lon + (step.to.lon - step.from.lon) * ratio;

        if (step.mode === 'plane') {
          const arcHeight = Math.sin(Math.PI * ratio) * 2.5; 
          points.push([lat + arcHeight, lon]);
        } else {
          points.push([lat, lon]);
        }
      }
      points.push([step.to.lat, step.to.lon]);
      return points;
    });
  }, [visibleSteps]);

  const bounds = useMemo(() => {
    if (visibleSteps.length === 0) return null;
    const coords = visibleSteps.flatMap(s => [
      [s.from.lat, s.from.lon] as [number, number],
      [s.to.lat, s.to.lon] as [number, number]
    ]);
    return L.latLngBounds(coords);
  }, [visibleSteps]);

  // Fonction pour obtenir l'icône de marqueur personnalisée selon l'état
  const getMarkerIcon = (completed?: boolean) => {
    return L.icon({
      iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.3.1/images/marker-icon.png',
      iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.3.1/images/marker-icon-2x.png',
      shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.3.1/images/marker-shadow.png',
      iconSize: [25, 41],
      iconAnchor: [12, 41],
      popupAnchor: [1, -34],
      shadowSize: [41, 41],
      className: completed ? 'marker-done' : ''
    });
  };

  const tileUrl = "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png";

  if (!isMounted || allSteps.length === 0) return (
    <div className="w-full h-full rounded-[2rem] glass-card flex items-center justify-center min-h-[300px]">
      <div className="flex flex-col items-center gap-4">
        <div className="h-8 w-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
        <span className="text-[10px] font-bold uppercase tracking-widest text-primary/70">Initialisation de la navigation...</span>
      </div>
    </div>
  );

  return (
    <div className="relative w-full h-full rounded-[2rem] overflow-hidden glass-card border-white/10">
      <MapContainer
        bounds={bounds || undefined}
        scrollWheelZoom={false}
        className="h-full w-full z-0"
      >
        <TileLayer
          attribution='&copy; StellarPath'
          url={tileUrl}
        />
        
        {bounds && <ChangeView bounds={bounds} />}

        {visibleSteps.map((step, idx) => (
          <React.Fragment key={`step-${idx}`}>
            <Marker 
              position={[step.from.lat, step.from.lon]} 
              icon={getMarkerIcon(step.completed)}
            />
            <Marker 
              position={[step.to.lat, step.to.lon]} 
              icon={getMarkerIcon(step.completed)}
            />
            
            <Polyline
              positions={segments[idx]}
              pathOptions={{
                color: step.completed ? '#6b7280' : (step.color || '#4A26DE'),
                weight: step.mode === 'walking' ? 3 : 4,
                dashArray: step.mode === 'plane' ? '12, 12' : 'none',
                lineCap: 'round',
                opacity: step.completed ? 0.5 : 0.9,
                className: (step.mode === 'plane' && !step.completed) ? 'route-flow-animation' : ''
              }}
            />
          </React.Fragment>
        ))}
      </MapContainer>
      
      <div className="absolute top-4 left-4 z-10 pointer-events-none flex flex-col gap-2">
        <div className="bg-black/60 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/10 flex items-center gap-2">
          <div className="h-2 w-2 rounded-full bg-primary animate-pulse" />
          <span className="text-[9px] font-bold uppercase tracking-widest text-white/90">
            {visibleSteps.length} / {allSteps.length} État de la mission
          </span>
        </div>
      </div>
    </div>
  );
};
