
"use client";

import React, { useEffect, useState } from 'react';
import { Clock, Map as MapIcon, Navigation, ArrowLeft, MoreHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { JourneyMap } from '@/components/JourneyMap';

interface JourneyResultProps {
  from: string;
  to: string;
  onEdit: () => void;
}

export const JourneyResult = ({ from, to, onEdit }: JourneyResultProps) => {
  const [stats, setStats] = useState({ distance: '...', duration: '...' });

  useEffect(() => {
    // Fictional realistic-looking data generation based on names to keep it stable
    const seed = from.length + to.length;
    const dist = Math.floor((seed * 450) % 12000) + 800;
    const durH = Math.floor(dist / 850);
    const durM = Math.floor((seed * 13) % 60);
    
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

        {/* The Map Component */}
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
              <span className="text-[10px] uppercase tracking-widest text-muted-foreground font-semibold">Distance Totale</span>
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
