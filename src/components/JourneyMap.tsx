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

      // Calculer la distance pour adapter la hauteur de l'arc avion
      const dLat = step.to.lat - step.from.lat;
      const dLon = step.to.lon - step.from.lon;
      const dist = Math.sqrt(dLat * dLat + dLon * dLon);
      // Hauteur de l'arc : environ 30% de la distance, bridée entre 0.05 et 2.5 degrés
      const peakHeight = Math.min(2.5, Math.max(0.05, dist * 0.3));

      for (let i = 1; i < resolution; i++) {
        const ratio = i / resolution;
        const lat = step.from.lat + (step.to.lat - step.from.lat) * ratio;
        const lon = step.from.lon + (step.to.lon - step.from.lon) * ratio;

        if (step.mode === 'plane') {
          const arcHeight = Math.sin(Math.PI * ratio) * peakHeight; 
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
    
    // Focus sur les étapes non terminées en priorité
    const activeSteps = visibleSteps.filter(s => !s.completed);
    const stepsToZoom = activeSteps.length > 0 ? activeSteps : visibleSteps;
    
    const coords: [number, number][] = [];
    stepsToZoom.forEach((step) => {
      coords.push([step.from.lat, step.from.lon]);
      coords.push([step.to.lat, step.to.lon]);
      if (step.path && Array.isArray(step.path)) {
        step.path.forEach(p => {
          if (p && typeof p.lat === 'number' && typeof p.lon === 'number') {
            coords.push([p.lat, p.lon]);
          }
        });
      }
    });

    if (coords.length === 0) return null;
    return L.latLngBounds(coords);
  }, [visibleSteps]);

  const createNumberedIcon = (number: number, color: string, isCompleted: boolean) => {
    const finalColor = isCompleted ? '#6b7280' : color;
    const svgTemplate = `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="40" height="40">
        <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z" fill="${finalColor}" stroke="white" stroke-width="1"/>
        <circle cx="12" cy="9" r="7" fill="white" />
        <text x="12" y="11.5" font-family="Space Grotesk" font-size="9" font-weight="bold" text-anchor="middle" fill="${finalColor}">${number}</text>
      </svg>
    `;
    
    return L.divIcon({
      html: svgTemplate,
      className: 'custom-div-icon',
      iconSize: [40, 40],
      iconAnchor: [20, 40],
    });
  };

  const createSimpleIcon = (color: string, isCompleted: boolean) => {
    const finalColor = isCompleted ? '#6b7280' : color;
    const svgTemplate = `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="${finalColor}" width="24" height="24" stroke="white" stroke-width="1.5">
        <circle cx="12" cy="12" r="8" />
      </svg>
    `;
    
    return L.divIcon({
      html: svgTemplate,
      className: 'custom-div-icon-simple',
      iconSize: [24, 24],
      iconAnchor: [12, 12],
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
          const stepNumber = allSteps.indexOf(step) + 1;
          
          return (
            <React.Fragment key={`step-${idx}`}>
              <Marker 
                position={[step.from.lat, step.from.lon]} 
                icon={createNumberedIcon(stepNumber, stepColor, !!step.completed)}
              />
              
              <Marker 
                position={[step.to.lat, step.to.lon]} 
                icon={createSimpleIcon(stepColor, !!step.completed)}
              />
              
              <Polyline
                positions={segments[idx]}
                pathOptions={{
                  color: stepColor,
                  weight: step.mode === 'walking' ? 3 : 5,
                  dashArray: !step.completed ? '8, 8' : 'none',
                  lineCap: 'round',
                  opacity: step.completed ? 0.4 : 0.8,
                  className: !step.completed ? 'route-flow-animation' : ''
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