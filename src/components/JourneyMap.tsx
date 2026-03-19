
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
}

interface JourneyMapProps {
  steps?: MapStep[];
  // Support pour l'ancien format (compatibilité JourneyResult)
  from?: Location;
  to?: Location;
  mode?: TransportMode;
  customPath?: [number, number][] | null;
}

// Composant interne pour ajuster la vue de la carte à tous les tracés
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

  // Normalisation des données pour gérer les deux formats de props
  const allSteps = useMemo(() => {
    if (steps && steps.length > 0) return steps;
    if (from && to && mode) {
      return [{ from, to, mode, path: customPath }];
    }
    return [];
  }, [steps, from, to, mode, customPath]);

  // Calcul des positions pour chaque segment
  const segments = useMemo(() => {
    return allSteps.map(step => {
      if (step.path && step.path.length > 0) {
        return step.path;
      }

      const points: [number, number][] = [[step.from.lat, step.from.lon]];
      const resolution = 40;

      for (let i = 1; i < resolution; i++) {
        const ratio = i / resolution;
        const lat = step.from.lat + (step.to.lat - step.from.lat) * ratio;
        const lon = step.from.lon + (step.to.lon - step.from.lon) * ratio;

        if (step.mode === 'plane') {
          // Arc de vol
          const arcHeight = Math.sin(Math.PI * ratio) * 2.5; 
          points.push([lat + arcHeight, lon]);
        } else {
          // Ligne directe (fallback si pas d'OSRM)
          points.push([lat, lon]);
        }
      }
      points.push([step.to.lat, step.to.lon]);
      return points;
    });
  }, [allSteps]);

  // Calcul des limites de la carte pour tout afficher
  const bounds = useMemo(() => {
    if (allSteps.length === 0) return null;
    const coords = allSteps.flatMap(s => [
      [s.from.lat, s.from.lon] as [number, number],
      [s.to.lat, s.to.lon] as [number, number]
    ]);
    return L.latLngBounds(coords);
  }, [allSteps]);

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

        {allSteps.map((step, idx) => (
          <React.Fragment key={`step-${idx}`}>
            <Marker position={[step.from.lat, step.from.lon]} />
            {idx === allSteps.length - 1 && <Marker position={[step.to.lat, step.to.lon]} />}
            
            <Polyline
              positions={segments[idx]}
              pathOptions={{
                color: step.mode === 'plane' ? 'hsl(var(--primary))' : 
                       step.mode === 'car' ? 'hsl(var(--accent))' : 
                       '#10b981', // Vert pour la marche
                weight: step.mode === 'walking' ? 3 : 4,
                dashArray: step.mode === 'plane' ? '12, 12' : 'none',
                lineCap: 'round',
                opacity: 0.9,
                className: step.mode === 'plane' ? 'route-flow-animation' : ''
              }}
            />
          </React.Fragment>
        ))}
      </MapContainer>
      
      <div className="absolute top-4 left-4 z-10 pointer-events-none flex flex-col gap-2">
        <div className="bg-black/60 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/10 flex items-center gap-2">
          <div className="h-2 w-2 rounded-full bg-primary animate-pulse" />
          <span className="text-[9px] font-bold uppercase tracking-widest text-white/90">
            {allSteps.length} Étape{allSteps.length > 1 ? 's' : ''} Détectée{allSteps.length > 1 ? 's' : ''}
          </span>
        </div>
      </div>
    </div>
  );
};
