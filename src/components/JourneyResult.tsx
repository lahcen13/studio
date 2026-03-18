
"use client";

import React, { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { Clock, Map as MapIcon, Navigation, ArrowLeft, MoreHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Location } from './TravelForm';

// Import JourneyMap dynamically to avoid SSR issues with Leaflet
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
  onEdit: () => void;
}

export const JourneyResult = ({ from, to, onEdit }: JourneyResultProps) => {
  const [stats, setStats] = useState({ distance: '...', duration: '...' });

  useEffect(() => {
    // Haversine formula to calculate actual distance
    const R = 6371; // Earth radius in km
    const dLat = (to.lat - from.lat) * Math.PI / 180;
    const dLon = (to.lon - from.lon) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(from.lat * Math.PI / 180) * Math.cos(to.lat * Math.PI / 180) * 
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    const dist = Math.round(R * c);
    
    const durH = Math.floor(dist / 850); // Speed of an airplane
    const durM = Math.round(((dist / 850) % 1) * 60);
    
    setStats({
      distance: `${dist.toLocaleString()} km`,
      duration: `${durH}h ${durM}min`
    });
  }, [from, to]);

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
          <div className="flex items-center gap-3">
            <span className="text-[10px] uppercase tracking-[0.3em] text-muted-foreground font-bold hidden sm:inline">Système Actif</span>
            <div className="h-10 w-10 glass-card rounded-full flex items-center justify-center border-white/10">
              <Navigation className="h-4 w-4 text-accent animate-pulse" />
            </div>
          </div>
        </div>

        {/* The Dynamic Map Component */}
        <JourneyMap from={from} to={to} />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          <div className="glass-card p-6 rounded-3xl flex items-center gap-4 border-white/5">
            <div className="h-12 w-12 rounded-2xl bg-primary/10 flex items-center justify-center">
              <Clock className="h-6 w-6 text-primary" />
            </div>
            <div className="space-y-0.5">
              <span className="text-[10px] uppercase tracking-widest text-muted-foreground font-semibold">Durée Estimée</span>
              <p className="text-xl font-headline font-bold">{stats.duration}</p>
            </div>
          </div>
          
          <div className="glass-card p-6 rounded-3xl flex items-center gap-4 border-white/5">
            <div className="h-12 w-12 rounded-2xl bg-accent/10 flex items-center justify-center">
              <MapIcon className="h-6 w-6 text-accent" />
            </div>
            <div className="space-y-0.5">
              <span className="text-[10px] uppercase tracking-widest text-muted-foreground font-semibold">Distance Réelle</span>
              <p className="text-xl font-headline font-bold">{stats.distance}</p>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 pt-2">
          <Button variant="outline" className="flex-1 h-14 border-white/10 hover:bg-white/5 rounded-2xl flex items-center justify-center gap-3 transition-all">
            <MoreHorizontal className="h-5 w-5" />
            Détails techniques
          </Button>
          <Button className="flex-1 h-14 rounded-2xl btn-brilliant font-bold">
            Confirmer le Voyage
          </Button>
        </div>
      </div>
    </div>
  );
};
