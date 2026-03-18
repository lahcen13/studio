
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

interface JourneyResultProps {
  from: Location;
  to: Location;
  mode: TransportMode;
  onEdit: () => void;
  onModeChange: (mode: TransportMode) => void;
}

export const JourneyResult = ({ from, to, mode, onEdit, onModeChange }: JourneyResultProps) => {
  const [stats, setStats] = useState({ distance: '...', duration: '...', isMaritime: false });
  const [routePath, setRoutePath] = useState<[number, number][] | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const fetchRoute = async () => {
      // Haversine distance as baseline
      const R = 6371; 
      const dLat = (to.lat - from.lat) * Math.PI / 180;
      const dLon = (to.lon - from.lon) * Math.PI / 180;
      const a = 
        Math.sin(dLat/2) * Math.sin(dLat/2) +
        Math.cos(from.lat * Math.PI / 180) * Math.cos(to.lat * Math.PI / 180) * 
        Math.sin(dLon/2) * Math.sin(dLon/2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
      const directDist = Math.round(R * c);

      if (mode === 'plane') {
        const totalHours = directDist / 850;
        const durH = Math.floor(totalHours);
        const durM = Math.round((totalHours % 1) * 60);

        setStats({
          distance: `${directDist.toLocaleString()} km`,
          duration: `${durH}h ${durM}min`,
          isMaritime: false
        });
        setRoutePath(null); 
        return;
      }

      setIsLoading(true);
      try {
        // Detect intercontinental crossing (Europe <-> Africa)
        const isIntercontinental = (from.lat > 36 && to.lat < 35) || (from.lat < 35 && to.lat > 36);
        
        let totalDistance = 0;
        let finalPath: [number, number][] = [];
        let ferryWaitTime = 0;

        if (isIntercontinental) {
          // Ferry ports: Algeciras (ES) and Tanger Med (MA)
          const ferryES = { lon: -5.4491, lat: 36.1248 };
          const ferryMA = { lon: -5.8112, lat: 35.7927 };
          const [pStart, pEnd] = from.lat > 36 ? [ferryES, ferryMA] : [ferryMA, ferryES];
          
          ferryWaitTime = 3; // 3 hours for ferry crossing and wait

          // Fetch Segment 1 (Origin to Ferry Port)
          const res1 = await fetch(`https://router.project-osrm.org/route/v1/driving/${from.lon},${from.lat};${pStart.lon},${pStart.lat}?overview=full&geometries=geojson`);
          const data1 = await res1.json();
          
          // Fetch Segment 2 (Ferry Port to Destination)
          const res2 = await fetch(`https://router.project-osrm.org/route/v1/driving/${pEnd.lon},${pEnd.lat};${to.lon},${to.lat}?overview=full&geometries=geojson`);
          const data2 = await res2.json();

          if (data1.routes?.[0] && data2.routes?.[0]) {
            totalDistance = Math.round((data1.routes[0].distance + data2.routes[0].distance) / 1000) + 14; // +14km sea crossing
            const path1 = data1.routes[0].geometry.coordinates.map((c: any) => [c[1], c[0]]);
            const path2 = data2.routes[0].geometry.coordinates.map((c: any) => [c[1], c[0]]);
            finalPath = [...path1, [pStart.lat, pStart.lon], [pEnd.lat, pEnd.lon], ...path2] as [number, number][];
          } else {
            throw new Error("Segments missing");
          }
        } else {
          // Normal continental route
          const res = await fetch(`https://router.project-osrm.org/route/v1/driving/${from.lon},${from.lat};${to.lon},${to.lat}?overview=full&geometries=geojson`);
          const data = await res.json();
          if (data.routes?.[0]) {
            totalDistance = Math.round(data.routes[0].distance / 1000);
            finalPath = data.routes[0].geometry.coordinates.map((c: any) => [c[1], c[0]]);
          } else {
            throw new Error("No route");
          }
        }

        // Realistic duration calculation
        const speed = mode === 'walking' ? 5 : 90; 
        const travelHours = totalDistance / speed;
        const totalHours = travelHours + ferryWaitTime;
        
        const days = Math.floor(totalHours / 24);
        const hours = Math.floor(totalHours % 24);
        const minutes = Math.round((totalHours % 1) * 60);

        let durationStr = "";
        if (days > 0) durationStr += `${days}j `;
        if (hours > 0 || days === 0) durationStr += `${hours}h `;
        durationStr += `${minutes}min`;

        setStats({
          distance: `${totalDistance.toLocaleString()} km`,
          duration: durationStr,
          isMaritime: isIntercontinental
        });
        setRoutePath(finalPath);

      } catch (error) {
        // Fallback to direct calculation if API fails
        const speed = mode === 'walking' ? 5 : 90;
        const durationHours = (directDist * 1.2) / speed;
        setStats({
          distance: `${Math.round(directDist * 1.2).toLocaleString()} km`,
          duration: `${Math.floor(durationHours)}h ${Math.round((durationHours % 1) * 60)}min`,
          isMaritime: false
        });
        setRoutePath([[from.lat, from.lon], [to.lat, to.lon]]);
      } finally {
        setIsLoading(false);
      }
    };

    fetchRoute();
  }, [from, to, mode]);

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
                <span className="text-[9px] uppercase tracking-wider text-accent font-bold">Liaison maritime incluse</span>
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
              <span className="text-[10px] uppercase tracking-widest text-muted-foreground font-semibold">Temps Estimé</span>
              <p className="text-xl font-headline font-bold">{stats.duration}</p>
            </div>
          </div>
          
          <div className="glass-card p-6 rounded-3xl flex items-center gap-4 border-white/5">
            <div className="h-12 w-12 rounded-2xl bg-accent/10 flex items-center justify-center">
              <MapIcon className="h-6 w-6 text-accent" />
            </div>
            <div className="space-y-0.5">
              <span className="text-[10px] uppercase tracking-widest text-muted-foreground font-semibold">Distance Estimée</span>
              <p className="text-xl font-headline font-bold">{stats.distance}</p>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 pt-2">
          <Button className="flex-1 h-14 rounded-2xl btn-brilliant font-bold" disabled={isLoading}>
            {isLoading ? "Calcul en cours..." : "Confirmer le Voyage"}
          </Button>
        </div>
      </div>
    </div>
  );
};
