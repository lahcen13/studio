
"use client";

import React, { useEffect, useState, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Polyline, useMap } from 'react-leaflet';
import { Location, TransportMode } from './TravelForm';
import L from 'leaflet';

interface PathPoint {
  lat: number;
  lon: number;
}

interface MapStep {
  from: Location;
  to: Location;
  mode: TransportMode;
  path?: PathPoint[] | null;
  completed?: boolean;
  hidden?: boolean;
  color?: string;
}

interface JourneyMapProps {
  steps?: MapStep[];
  from?: Location;
  to?: Location;
  mode?: TransportMode;
  customPath?: PathPoint[] | null;
}

function ChangeView({ bounds }: { bounds: L.LatLngBoundsExpression }) {
  const map = useMap();
  useEffect(() => {
    if (bounds) {
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 12, animate: true });
    }
  }, [bounds, map]);
  return null;
}

export const JourneyMap = ({ steps, from, to, mode, customPath }: JourneyMapProps) => {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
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
      if (step.path && step.path.length > 0) {
        return step.path.map(p => [p.lat, p.lon] as [number, number]);
      }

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
    
    // On filtre les étapes qui ne sont pas encore terminées (pas grises)
    const activeSteps = visibleSteps.filter(s => !s.completed);
    
    // Si il y a des étapes actives, on zoom sur elles. Sinon on zoom sur tout le voyage.
    const stepsToZoom = activeSteps.length > 0 ? activeSteps : visibleSteps;
    
    const coords: [number, number][] = [];
    stepsToZoom.forEach((step, idx) => {
      // On ajoute les points de départ et d'arrivée
      coords.push([step.from.lat, step.from.lon]);
      coords.push([step.to.lat, step.to.lon]);
      
      // On ajoute aussi les points du tracé réel pour un zoom plus précis
      if (step.path && step.path.length > 0) {
        step.path.forEach(p => coords.push([p.lat, p.lon]));
      }
    });

    return L.latLngBounds(coords);
  }, [visibleSteps]);

  // Fonction pour générer une icône SVG colorée
  const createColoredIcon = (color: string) => {
    const svgTemplate = `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="${color}" width="32" height="32" stroke="white" stroke-width="1.5">
        <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>
      </svg>
    `;
    
    return L.divIcon({
      html: svgTemplate,
      className: 'custom-div-icon',
      iconSize: [32, 32],
      iconAnchor: [16, 32],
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

        {visibleSteps.map((step, idx) => {
          const stepColor = step.completed ? '#6b7280' : (step.color || '#4A26DE');
          const icon = createColoredIcon(stepColor);
          
          return (
            <React.Fragment key={`step-${idx}`}>
              <Marker 
                position={[step.from.lat, step.from.lon]} 
                icon={icon}
              />
              <Marker 
                position={[step.to.lat, step.to.lon]} 
                icon={icon}
              />
              
              <Polyline
                positions={segments[idx]}
                pathOptions={{
                  color: stepColor,
                  weight: step.mode === 'walking' ? 3 : 4,
                  dashArray: step.mode === 'plane' ? '12, 12' : 'none',
                  lineCap: 'round',
                  opacity: step.completed ? 0.5 : 0.9,
                  className: (step.mode === 'plane' && !step.completed) ? 'route-flow-animation' : ''
                }}
              />
            </React.Fragment>
          );
        })}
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
