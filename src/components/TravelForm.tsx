
"use client";

import React, { useState } from 'react';
import { MapPin, PlaneTakeoff, PlaneLanding, ArrowUpDown, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

interface TravelFormProps {
  onSubmit: (data: { from: string; to: string }) => void;
}

export const TravelForm = ({ onSubmit }: TravelFormProps) => {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [error, setError] = useState('');

  const handleSwap = (e: React.MouseEvent) => {
    e.preventDefault();
    setFrom(to);
    setTo(from);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!from.trim() || !to.trim()) {
      setError('Veuillez remplir les deux villes pour tracer votre destin.');
      setTimeout(() => setError(''), 3000);
      return;
    }
    onSubmit({ from, to });
  };

  return (
    <div className="w-full max-w-md animate-fade-in-up">
      <div className="glass-card p-8 rounded-3xl space-y-8">
        <div className="text-center space-y-2">
          <h1 className="font-headline text-4xl font-bold tracking-tight bg-gradient-to-r from-white to-white/60 bg-clip-text text-transparent">
            StellarPath
          </h1>
          <p className="text-muted-foreground text-sm font-medium">
            Visualisez votre prochaine aventure interstellaire.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6 relative">
          <div className="space-y-4 relative">
            <div className="space-y-2">
              <Label htmlFor="from" className="text-xs uppercase tracking-widest text-muted-foreground ml-1">
                Départ
              </Label>
              <div className="relative">
                <PlaneTakeoff className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-primary/70" />
                <Input
                  id="from"
                  placeholder="Paris, France"
                  value={from}
                  onChange={(e) => setFrom(e.target.value)}
                  className="pl-10 h-14 bg-white/5 border-white/10 focus:border-primary/50 focus:ring-primary/20 rounded-2xl"
                />
              </div>
            </div>

            <div className="flex justify-center -my-4 relative z-10">
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={handleSwap}
                className="rounded-full h-10 w-10 bg-card border-white/10 hover:bg-white/10 hover:text-accent transition-transform hover:rotate-180 duration-500"
              >
                <ArrowUpDown className="h-5 w-5" />
              </Button>
            </div>

            <div className="space-y-2">
              <Label htmlFor="to" className="text-xs uppercase tracking-widest text-muted-foreground ml-1">
                Destination
              </Label>
              <div className="relative">
                <PlaneLanding className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-accent/70" />
                <Input
                  id="to"
                  placeholder="Tokyo, Japon"
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                  className="pl-10 h-14 bg-white/5 border-white/10 focus:border-primary/50 focus:ring-primary/20 rounded-2xl"
                />
              </div>
            </div>
          </div>

          {error && (
            <p className="text-destructive text-xs text-center font-medium animate-pulse">
              {error}
            </p>
          )}

          <Button type="submit" className="w-full h-14 rounded-2xl font-headline text-lg font-bold btn-brilliant flex items-center gap-2">
            Tracer l'Itinéraire
            <Sparkles className="h-5 w-5" />
          </Button>
        </form>
      </div>
    </div>
  );
};
