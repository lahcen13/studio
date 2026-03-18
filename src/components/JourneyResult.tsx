
"use client";

import React, { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { Clock, Map as MapIcon, Navigation, ArrowLeft, Plane, Car, Footprints, Loader2 } from 'lucide-react';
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
  const [stats, setStats] = useState({ distance: '...', duration: '...' });
  const [routePath, setRoutePath] = useState<[number, number][] | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const fetchRoute = async () => {
      if (mode === 'plane') {
        // Simple Haversine for plane
        const R = 6371; 
        const dLat = (to.lat - from.lat) * Math.PI / 180;
        const dLon = (to.lon - from.lon) * Math.PI / 180;
        const a = 
          Math.sin(dLat/2) * Math.sin(dLat/2) +
          Math.cos(from.lat * Math.PI / 180) * Math.cos(to.lat * Math.PI / 180) * 
          Math.sin(dLon/2) * Math.sin(dLon/2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
        const dist = Math.round(R * c);
        const totalHours = dist / 850;
        const durH = Math.floor(totalHours);
        const durM = Math.round((totalHours % 1) * 60);

        setStats({
          distance: `${dist.toLocaleString()} km`,
          duration: `${durH}h ${durM}min`
        });
        setRoutePath(null); // Let JourneyMap handle the arc
        return;
      }

      setIsLoading(true);
      try {
        const profile = mode === 'car' ? 'driving' : 'foot';
        const res = await fetch(`https://router.project-osrm.org/route/v1/${profile}/${from.lon},${from.lat};${to.lon},${to.lat}?overview=full&geometries=geojson`);
        const data = await res.json();

        if (data.routes && data.routes[0]) {
          const route = data.routes[0];
          const distKm = Math.round(route.distance / 1000);
          const durationSec = route.duration;
          
          const hours = Math.floor(durationSec / 3600);
          const minutes = Math.round((durationSec % 3600) / 60);

          setStats({
            distance: `${distKm.toLocaleString()} km`,
            duration: hours > 24 ? `${Math.floor(hours/24)}j ${hours%24}h` : `${hours}h ${minutes}min`
          });

          // Convert GeoJSON [lon, lat] to Leaflet [lat, lon]
          const points = route.geometry.coordinates.map((coord: [number, number]) => [coord[1], coord[0]] as [number, number]);
          setRoutePath(points);
        }
      } catch (error) {
        console.error("Routing error:", error);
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
            <span className="text-[10px] uppercase tracking-[0.3em] text-muted-foreground font-bold hidden sm:inline">Système Actif</span>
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
