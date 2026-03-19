
"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { PlaneTakeoff, PlaneLanding, ArrowUpDown, Sparkles, Loader2, MapPin, Plane, Car, Footprints } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/lib/language-context';

export type TransportMode = 'plane' | 'car' | 'walking';

export interface Location {
  name: string;
  lat: number;
  lon: number;
}

interface TravelFormProps {
  onSubmit: (data: { from: Location; to: Location; mode: TransportMode }) => void;
  compact?: boolean;
}

export const TravelForm = ({ onSubmit, compact = false }: TravelFormProps) => {
  const { t, language } = useTranslation();
  const [fromQuery, setFromQuery] = useState('');
  const [toQuery, setToQuery] = useState('');
  const [mode, setMode] = useState<TransportMode>('plane');
  const [fromSuggestions, setFromSuggestions] = useState<Location[]>([]);
  const [toSuggestions, setToSuggestions] = useState<Location[]>([]);
  const [selectedFrom, setSelectedFrom] = useState<Location | null>(null);
  const [selectedTo, setSelectedTo] = useState<Location | null>(null);
  const [isSearchingFrom, setIsSearchingFrom] = useState(false);
  const [isSearchingTo, setIsSearchingTo] = useState(false);
  const [error, setError] = useState('');

  // Determine which icons to show based on mode
  const getFieldIcons = () => {
    switch (mode) {
      case 'car':
        return { from: MapPin, to: Car };
      case 'walking':
        return { from: MapPin, to: Footprints };
      case 'plane':
      default:
        return { from: PlaneTakeoff, to: PlaneLanding };
    }
  };

  const Icons = getFieldIcons();
  const FromIcon = Icons.from;
  const ToIcon = Icons.to;

  const fetchSuggestions = useCallback(async (query: string, setSuggestions: (s: Location[]) => void, setLoading: (l: boolean) => void) => {
    if (query.length < 2) {
      setSuggestions([]);
      return;
    }
    
    setLoading(true);
    try {
      const res = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(query)}&limit=6&lang=${language}`);
      if (!res.ok) {
        console.warn('Geocoding API responded with error', res.status);
        setSuggestions([]);
        return;
      }
      
      const data = await res.json();
      const features = data?.features || [];
      
      const results = features.map((f: any) => {
        const props = f.properties;
        const name = props.name || '';
        const city = props.city || '';
        const state = props.state || '';
        const country = props.country || '';
        
        const displayName = [name, city !== name ? city : '', state, country]
          .filter(Boolean)
          .join(', ');

        return {
          name: displayName,
          lat: f.geometry.coordinates[1],
          lon: f.geometry.coordinates[0],
        };
      });
      
      setSuggestions(results);
    } catch (err) {
      console.error("Geocoding fetch error", err);
      setSuggestions([]);
    } finally {
      setLoading(false);
    }
  }, [language]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (!selectedFrom) fetchSuggestions(fromQuery, setFromSuggestions, setIsSearchingFrom);
    }, 400);
    return () => clearTimeout(timer);
  }, [fromQuery, selectedFrom, fetchSuggestions]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (!selectedTo) fetchSuggestions(toQuery, setToSuggestions, setIsSearchingTo);
    }, 400);
    return () => clearTimeout(timer);
  }, [toQuery, selectedTo, fetchSuggestions]);

  const handleSwap = (e: React.MouseEvent) => {
    e.preventDefault();
    const tempQ = fromQuery;
    const tempS = selectedFrom;
    setFromQuery(toQuery);
    setSelectedFrom(selectedTo);
    setToQuery(tempQ);
    setSelectedTo(tempS);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFrom || !selectedTo) {
      setError(t('select_city_error'));
      setTimeout(() => setError(''), 3000);
      return;
    }
    onSubmit({ from: selectedFrom, to: selectedTo, mode });
  };

  return (
    <div className={cn("w-full mx-auto animate-fade-in-up", !compact && "max-w-md")}>
      <div className={cn("glass-card rounded-[2rem] space-y-4 md:space-y-6", compact ? "p-5 md:p-6" : "p-6 md:p-8")}>
        {!compact && (
          <div className="text-center space-y-2">
            <h1 className="font-headline text-3xl md:text-4xl font-bold tracking-tight bg-gradient-to-r from-white to-white/60 bg-clip-text text-transparent">
              {t('app_title')}
            </h1>
            <p className="text-muted-foreground text-xs md:text-sm font-medium">
              Plan your multi-step journey.
            </p>
          </div>
        )}

        <div className="flex justify-center gap-2 md:gap-4 p-1 bg-white/5 rounded-xl md:rounded-2xl border border-white/10">
          {[
            { id: 'plane', icon: Plane, label: t('vol') },
            { id: 'car', icon: Car, label: t('route') },
            { id: 'walking', icon: Footprints, label: t('pied') },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setMode(item.id as TransportMode)}
              className={cn(
                "flex-1 flex flex-col items-center justify-center py-2 md:py-3 rounded-lg md:rounded-xl transition-all duration-300 gap-1",
                mode === item.id 
                  ? "bg-primary/20 text-white shadow-[0_0_15px_rgba(74,38,222,0.3)] border border-primary/30" 
                  : "text-muted-foreground hover:bg-white/5"
              )}
            >
              <item.icon className={cn("h-5 w-5 md:h-6 md:w-6", mode === item.id ? "animate-pulse" : "")} />
              <span className="text-[8px] font-bold uppercase tracking-widest">{item.label}</span>
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 md:space-y-6">
          <div className="space-y-3 md:space-y-4">
            <div className="space-y-1 md:space-y-2 relative z-30">
              <Label htmlFor="from" className="text-[10px] uppercase tracking-widest text-muted-foreground ml-1">
                {t('point_departure')}
              </Label>
              <div className="relative">
                <FromIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 md:h-5 md:w-5 text-primary/70" />
                <Input
                  id="from"
                  placeholder="Ex: Marseille, France"
                  value={fromQuery}
                  onChange={(e) => {
                    setFromQuery(e.target.value);
                    setSelectedFrom(null);
                  }}
                  className="pl-9 md:pl-10 h-12 md:h-14 bg-white/5 border-white/10 focus:border-primary/50 focus:ring-primary/20 rounded-xl md:rounded-2xl text-sm"
                  autoComplete="off"
                />
                {isSearchingFrom && (
                  <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-primary animate-spin" />
                )}
              </div>
              
              {fromSuggestions.length > 0 && !selectedFrom && (
                <div className="absolute z-50 w-full mt-1 md:mt-2 bg-card/95 backdrop-blur-xl border border-white/10 rounded-xl md:rounded-2xl overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.5)] max-h-48 md:max-h-60 overflow-y-auto">
                  {fromSuggestions.map((s, i) => (
                    <button
                      key={i}
                      type="button"
                      className="w-full px-3 md:px-4 py-2 md:py-3 text-left text-xs md:text-sm hover:bg-white/10 flex items-start gap-3 transition-colors border-b border-white/5 last:border-0"
                      onClick={() => {
                        setSelectedFrom(s);
                        setFromQuery(s.name);
                        setFromSuggestions([]);
                      }}
                    >
                      <MapPin className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                      <span className="truncate">{s.name}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-center -my-3 md:-my-4 relative z-20">
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={handleSwap}
                className="rounded-full h-8 w-8 md:h-10 md:w-10 bg-card border-white/10 hover:bg-white/10 hover:text-accent transition-transform hover:rotate-180 duration-500"
              >
                <ArrowUpDown className="h-4 w-4 md:h-5 md:w-5" />
              </Button>
            </div>

            <div className="space-y-1 md:space-y-2 relative z-10">
              <Label htmlFor="to" className="text-[10px] uppercase tracking-widest text-muted-foreground ml-1">
                {t('point_arrival')}
              </Label>
              <div className="relative">
                <ToIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 md:h-5 md:w-5 text-accent/70" />
                <Input
                  id="to"
                  placeholder="Ex: Lyon, France"
                  value={toQuery}
                  onChange={(e) => {
                    setToQuery(e.target.value);
                    setSelectedTo(null);
                  }}
                  className="pl-9 md:pl-10 h-12 md:h-14 bg-white/5 border-white/10 focus:border-primary/50 focus:ring-primary/20 rounded-xl md:rounded-2xl text-sm"
                  autoComplete="off"
                />
                {isSearchingTo && (
                  <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-accent animate-spin" />
                )}
              </div>
              
              {toSuggestions.length > 0 && !selectedTo && (
                <div className="absolute z-50 w-full mt-1 md:mt-2 bg-card/95 backdrop-blur-xl border border-white/10 rounded-xl md:rounded-2xl overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.5)] max-h-48 md:max-h-60 overflow-y-auto">
                  {toSuggestions.map((s, i) => (
                    <button
                      key={i}
                      type="button"
                      className="w-full px-3 md:px-4 py-2 md:py-3 text-left text-xs md:text-sm hover:bg-white/10 flex items-start gap-3 transition-colors border-b border-white/5 last:border-0"
                      onClick={() => {
                        setSelectedTo(s);
                        setToQuery(s.name);
                        setToSuggestions([]);
                      }}
                    >
                      <MapPin className="h-4 w-4 text-accent mt-0.5 shrink-0" />
                      <span className="truncate">{s.name}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {error && (
            <p className="text-destructive text-[10px] text-center font-medium animate-pulse">
              {error}
            </p>
          )}

          <Button 
            type="submit" 
            disabled={!selectedFrom || !selectedTo}
            className="w-full h-12 md:h-14 rounded-xl md:rounded-2xl font-headline text-base md:text-lg font-bold btn-brilliant flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {t('calculate_route')}
            <Sparkles className="h-5 w-5" />
          </Button>
        </form>
      </div>
    </div>
  );
};
