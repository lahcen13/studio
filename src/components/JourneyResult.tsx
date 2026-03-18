
"use client";

import React, { useEffect, useState } from 'react';
import { Clock, Map, Navigation, ArrowLeft, MoreHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface JourneyResultProps {
  from: string;
  to: string;
  onEdit: () => void;
}

export const JourneyResult = ({ from, to, onEdit }: JourneyResultProps) => {
  const [stats, setStats] = useState({ distance: '...', duration: '...' });

  useEffect(() => {
    // Fictional realistic-looking data generation
    const dist = Math.floor(Math.random() * 8000) + 500;
    const durH = Math.floor(dist / 800);
    const durM = Math.floor(Math.random() * 60);
    
    setStats({
      distance: `${dist.toLocaleString()} km`,
      duration: `${durH}h ${durM}min`
    });
  }, []);

  return (
    <div className="w-full max-w-2xl animate-fade-in-up">
      <div className="glass-card p-8 md:p-12 rounded-[2.5rem] space-y-10">
        
        <div className="flex justify-between items-center">
          <Button 
            variant="ghost" 
            onClick={onEdit}
            className="text-muted-foreground hover:text-white flex items-center gap-2 rounded-xl"
          >
            <ArrowLeft className="h-4 w-4" />
            Modifier
          </Button>
          <div className="h-10 w-10 glass-card rounded-full flex items-center justify-center">
            <Navigation className="h-4 w-4 text-accent animate-pulse" />
          </div>
        </div>

        <div className="relative py-12 px-4">
          <div className="flex justify-between items-start relative z-10">
            <div className="space-y-2 max-w-[40%]">
              <span className="text-xs uppercase tracking-[0.2em] text-primary font-bold">Origine</span>
              <h2 className="text-2xl font-headline font-bold break-words">{from}</h2>
            </div>
            
            <div className="space-y-2 text-right max-w-[40%]">
              <span className="text-xs uppercase tracking-[0.2em] text-accent font-bold">Destination</span>
              <h2 className="text-2xl font-headline font-bold break-words">{to}</h2>
            </div>
          </div>

          <div className="absolute top-1/2 left-0 w-full h-px -translate-y-1/2 pointer-events-none overflow-visible">
            <svg width="100%" height="200" viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute top-1/2 left-0 -translate-y-1/2 w-full h-[200px]">
              <path 
                d="M 5,50 Q 50,0 95,50" 
                fill="transparent" 
                stroke="url(#gradient-path)" 
                strokeWidth="2" 
                strokeDasharray="1000" 
                strokeDashoffset="1000"
                className="animate-path-draw"
              />
              <defs>
                <linearGradient id="gradient-path" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="hsl(var(--primary))" />
                  <stop offset="100%" stopColor="hsl(var(--accent))" />
                </linearGradient>
              </defs>
            </svg>
            <div className="absolute top-1/2 left-[5%] -translate-y-1/2 h-4 w-4 rounded-full bg-primary shadow-[0_0_15px_hsl(var(--primary))] z-20" />
            <div className="absolute top-1/2 right-[5%] -translate-y-1/2 h-4 w-4 rounded-full bg-accent shadow-[0_0_15px_hsl(var(--accent))] z-20" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 pt-4">
          <div className="glass-card p-6 rounded-3xl flex flex-col items-center justify-center text-center space-y-2 border-white/5">
            <Clock className="h-6 w-6 text-primary" />
            <span className="text-[10px] uppercase tracking-widest text-muted-foreground font-semibold">Durée Estimée</span>
            <p className="text-xl font-headline font-bold">{stats.duration}</p>
          </div>
          <div className="glass-card p-6 rounded-3xl flex flex-col items-center justify-center text-center space-y-2 border-white/5">
            <Map className="h-6 w-6 text-accent" />
            <span className="text-[10px] uppercase tracking-widest text-muted-foreground font-semibold">Distance Totale</span>
            <p className="text-xl font-headline font-bold">{stats.distance}</p>
          </div>
        </div>

        <div className="pt-6">
          <Button variant="outline" className="w-full h-14 border-white/10 hover:bg-white/5 rounded-2xl flex items-center gap-3 transition-all">
            <MoreHorizontal className="h-5 w-5" />
            Détails de l'itinéraire
          </Button>
        </div>
      </div>
    </div>
  );
};
