
"use client";

import React, { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { Clock, Map as MapIcon, Navigation, ArrowLeft, Plane, Car, Footprints, Loader2, Anchor } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Location, TransportMode } from './TravelForm';
import { cn } from '@/lib/utils';

const JourneyMap = dynamic(
  () => import('./JourneyMap').then((mod) => mod.JourneyMap),
  { 
    ssr: false,
    loading: () => (
      <div className="w-full aspect-[16/9] rounded-[2rem] glass-card flex items-center justify-center">
        <div className="h-8 w-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    )
  }
);

interface PathPoint {
  lat: number;
  lon: number;
}

interface JourneyResultProps {
  from: Location;
  to: Location;
  mode: TransportMode;
  onEdit: () => void;
  onModeChange: (mode: TransportMode) => void;
}

// Base de données des hubs maritimes stratégiques
const PORTS = [
  { name: "Marseille", lat: 43.2965, lon: 5.3698 },
  { name: "Nice", lat: 43.6961, lon: 7.2717 },
  { name: "Barcelone", lat: 41.3851, lon: 2.1734 },
  { name: "Valence", lat: 39.4699, lon: -0.3763 },
  { name: "Almeria", lat: 36.8340, lon: -2.4637 },
  { name: "Algésiras", lat: 36.1248, lon: -5.4491 },
  { name: "Tanger Med", lat: 35.7927, lon: -5.8112 },
  { name: "Alger", lat: 36.7538, lon: 3.0588 },
  { name: "Oran", lat: 35.6987, lon: -0.6359 },
  { name: "Tunis", lat: 36.8065, lon: 10.1815 },
  { name: "Gênes", lat: 44.4056, lon: 8.9463 },
];

// Liaisons maritimes connues (durée en heures)
const FERRY_LINES = [
  { from: "Marseille", to: "Alger", duration: 20 },
  { from: "Marseille", to: "Tunis", duration: 22 },
  { from: "Algésiras", to: "Tanger Med", duration: 1.5 },
  { from: "Almeria", to: "Oran", duration: 8 },
  { from: "Barcelone", to: "Alger", duration: 14 },
  { from: "Nice", to: "Alger", duration: 24 },
];

export const JourneyResult = ({ from, to, mode, onEdit, onModeChange }: JourneyResultProps) => {
  const [stats, setStats] = useState({ distance: '...', duration: '...', isMaritime: false });
  const [routePath, setRoutePath] = useState<PathPoint[] | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const getDist = (l1: {lat: number, lon: number}, l2: {lat: number, lon: number}) => {
    const R = 6371;
    const dLat = (l2.lat - l1.lat) * Math.PI / 180;
    const dLon = (l2.lon - l1.lon) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) + Math.cos(l1.lat * Math.PI / 180) * Math.cos(l2.lat * Math.PI / 180) * Math.sin(dLon/2) * Math.sin(dLon/2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  };

  useEffect(() => {
    const fetchRoute = async () => {
      const directDist = Math.round(getDist(from, to));

      if (mode === 'plane') {
        const totalHours = directDist / 850;
        setStats({
          distance: `${directDist.toLocaleString()} km`,
          duration: `${Math.floor(totalHours)}h ${Math.round((totalHours % 1) * 60)}min`,
          isMaritime: false
        });
        setRoutePath(null); 
        return;
      }

      setIsLoading(true);
      try {
        // 1. Tenter un trajet terrestre direct via OSRM
        const resDirect = await fetch(`https://router.project-osrm.org/route/v1/driving/${from.lon},${from.lat};${to.lon},${to.lat}?overview=full&geometries=geojson`);
        const dataDirect = await resDirect.json();

        // Si OSRM trouve un chemin terrestre direct et qu'il n'est pas "absurde" (détour énorme)
        if (dataDirect.routes?.[0] && dataDirect.routes[0].distance < directDist * 2.5) {
          const totalDist = Math.round(dataDirect.routes[0].distance / 1000);
          const speed = mode === 'walking' ? 5 : 90;
          const hours = totalDist / speed;
          setStats({
            distance: `${totalDist.toLocaleString()} km`,
            duration: formatDuration(hours),
            isMaritime: false
          });
          setRoutePath(dataDirect.routes[0].geometry.coordinates.map((c: any) => ({ lat: c[1], lon: c[0] })));
        } 
        else {
          // 2. Stratégie Multi-Modale : Trouver la meilleure liaison Ferry
          let bestOption = null;
          let minTotalTime = Infinity;

          for (const line of FERRY_LINES) {
            const p1 = PORTS.find(p => p.name === line.from)!;
            const p2 = PORTS.find(p => p.name === line.to)!;
            
            // Calculer les deux sens possibles
            const pair1 = { start: p1, end: p2, dur: line.duration };
            const pair2 = { start: p2, end: p1, dur: line.duration };

            for (const pair of [pair1, pair2]) {
              const d1 = getDist(from, pair.start);
              const d2 = getDist(pair.end, to);
              const speed = mode === 'walking' ? 5 : 90;
              const totalTime = (d1 / speed) + pair.dur + (d2 / speed);

              if (totalTime < minTotalTime) {
                minTotalTime = totalTime;
                bestOption = { ...pair, d1, d2 };
              }
            }
          }

          if (bestOption) {
            // Fetch Segment 1
            const r1 = await fetch(`https://router.project-osrm.org/route/v1/driving/${from.lon},${from.lat};${bestOption.start.lon},${bestOption.start.lat}?overview=full&geometries=geojson`);
            const d1 = await r1.json();
            // Fetch Segment 2
            const r2 = await fetch(`https://router.project-osrm.org/route/v1/driving/${bestOption.end.lon},${bestOption.end.lat};${to.lon},${to.lat}?overview=full&geometries=geojson`);
            const d2 = await r2.json();

            if (d1.routes?.[0] && d2.routes?.[0]) {
              const path1 = d1.routes[0].geometry.coordinates.map((c: any) => ({ lat: c[1], lon: c[0] }));
              const path2 = d2.routes[0].geometry.coordinates.map((c: any) => ({ lat: c[1], lon: c[0] }));
              const seaDist = getDist(bestOption.start, bestOption.end);
              const totalDist = Math.round((d1.routes[0].distance + d2.routes[0].distance) / 1000 + seaDist);
              
              setStats({
                distance: `${totalDist.toLocaleString()} km`,
                duration: formatDuration(minTotalTime),
                isMaritime: true
              });
              setRoutePath([...path1, { lat: bestOption.start.lat, lon: bestOption.start.lon }, { lat: bestOption.end.lat, lon: bestOption.end.lon }, ...path2]);
            }
          }
        }
      } catch (error) {
        console.error("Routing error", error);
        // Fallback simple
        const speed = mode === 'walking' ? 5 : 90;
        const hours = (directDist * 1.2) / speed;
        setStats({
          distance: `${Math.round(directDist * 1.2).toLocaleString()} km`,
          duration: formatDuration(hours),
          isMaritime: false
        });
        setRoutePath([{ lat: from.lat, lon: from.lon }, { lat: to.lat, lon: to.lon }]);
      } finally {
        setIsLoading(false);
      }
    };

    fetchRoute();
  }, [from, to, mode]);

  const formatDuration = (totalHours: number) => {
    const days = Math.floor(totalHours / 24);
    const hours = Math.floor(totalHours % 24);
    const minutes = Math.round((totalHours % 1) * 60);
    let str = "";
    if (days > 0) str += `${days}j `;
    if (hours > 0 || days === 0) str += `${hours}h `;
    str += `${minutes}min`;
    return str;
  };

  return (
    <div className="w-full max-w-3xl animate-fade-in-up">
      <div className="glass-card p-6 md:p-10 rounded-[2.5rem] space-y-8">
        
        <div className="flex justify-between items-center">
          <Button 
            variant="ghost" 
            onClick={onEdit}
            className="text-muted-foreground hover:text-white flex items-center gap-2 rounded-xl"
          >
            <ArrowLeft className="h-4 w-4" />
            Modifier
          </Button>

          <div className="flex bg-white/5 p-1 rounded-xl border border-white/10">
            {[
              { id: 'plane', icon: Plane },
              { id: 'car', icon: Car },
              { id: 'walking', icon: Footprints },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => onModeChange(item.id as TransportMode)}
                className={cn(
                  "p-2 rounded-lg transition-all",
                  mode === item.id ? "bg-primary/20 text-white shadow-inner" : "text-muted-foreground hover:text-white"
                )}
              >
                <item.icon className="h-4 w-4" />
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            {stats.isMaritime && (
              <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 bg-accent/10 rounded-full border border-accent/20">
                <Anchor className="h-3 w-3 text-accent" />
                <span className="text-[9px] uppercase tracking-wider text-accent font-bold">Intermodalité Maritime</span>
              </div>
            )}
            <div className="h-10 w-10 glass-card rounded-full flex items-center justify-center border-white/10">
              {isLoading ? (
                <Loader2 className="h-4 w-4 text-accent animate-spin" />
              ) : (
                <Navigation className="h-4 w-4 text-accent animate-pulse" />
              )}
            </div>
          </div>
        </div>

        <JourneyMap from={from} to={to} mode={mode} customPath={routePath} />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          <div className="glass-card p-6 rounded-3xl flex items-center gap-4 border-white/5">
            <div className="h-12 w-12 rounded-2xl bg-primary/10 flex items-center justify-center">
              <Clock className="h-6 w-6 text-primary" />
            </div>
            <div className="space-y-0.5">
              <span className="text-[10px] uppercase tracking-widest text-muted-foreground font-semibold">Temps de Voyage</span>
              <p className="text-xl font-headline font-bold">{stats.duration}</p>
            </div>
          </div>
          
          <div className="glass-card p-6 rounded-3xl flex items-center gap-4 border-white/5">
            <div className="h-12 w-12 rounded-2xl bg-accent/10 flex items-center justify-center">
              <MapIcon className="h-6 w-6 text-accent" />
            </div>
            <div className="space-y-0.5">
              <span className="text-[10px] uppercase tracking-widest text-muted-foreground font-semibold">Distance Totale</span>
              <p className="text-xl font-headline font-bold">{stats.distance}</p>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 pt-2">
          <Button className="flex-1 h-14 rounded-2xl btn-brilliant font-bold" disabled={isLoading}>
            {isLoading ? "Optimisation..." : "Confirmer l'Itinéraire"}
          </Button>
        </div>
      </div>
    </div>
  );
};
