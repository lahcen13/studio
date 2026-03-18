
"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { PlaneTakeoff, PlaneLanding, ArrowUpDown, Sparkles, Loader2, MapPin } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export interface Location {
  name: string;
  lat: number;
  lon: number;
}

interface TravelFormProps {
  onSubmit: (data: { from: Location; to: Location }) => void;
}

export const TravelForm = ({ onSubmit }: TravelFormProps) => {
  const [fromQuery, setFromQuery] = useState('');
  const [toQuery, setToQuery] = useState('');
  const [fromSuggestions, setFromSuggestions] = useState<Location[]>([]);
  const [toSuggestions, setToSuggestions] = useState<Location[]>([]);
  const [selectedFrom, setSelectedFrom] = useState<Location | null>(null);
  const [selectedTo, setSelectedTo] = useState<Location | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchSuggestions = useCallback(async (query: string, setSuggestions: (s: Location[]) => void) => {
    if (query.length < 3) {
      setSuggestions([]);
      return;
    }
    try {
      const res = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(query)}&limit=5&type=city`);
      const data = await res.json();
      
      // Check if data and features exist before mapping
      const features = data?.features || [];
      const results = features.map((f: any) => ({
        name: `${f.properties.name}${f.properties.state ? `, ${f.properties.state}` : ''}, ${f.properties.country}`,
        lat: f.geometry.coordinates[1],
        lon: f.geometry.coordinates[0],
      }));
      setSuggestions(results);
    } catch (err) {
      console.error("Geocoding error", err);
      setSuggestions([]);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => fetchSuggestions(fromQuery, setFromSuggestions), 300);
    return () => clearTimeout(timer);
  }, [fromQuery, fetchSuggestions]);

  useEffect(() => {
    const timer = setTimeout(() => fetchSuggestions(toQuery, setToSuggestions), 300);
    return () => clearTimeout(timer);
  }, [toQuery, fetchSuggestions]);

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
      setError('Veuillez sélectionner des villes dans la liste suggérée.');
      setTimeout(() => setError(''), 3000);
      return;
    }
    onSubmit({ from: selectedFrom, to: selectedTo });
  };

  return (
    <div className="w-full max-w-md animate-fade-in-up">
      <div className="glass-card p-8 rounded-3xl space-y-8">
        <div className="text-center space-y-2">
          <h1 className="font-headline text-4xl font-bold tracking-tight bg-gradient-to-r from-white to-white/60 bg-clip-text text-transparent">
            StellarPath
          </h1>
          <p className="text-muted-foreground text-sm font-medium">
            Visualisez votre prochaine aventure avec précision.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6 relative">
          <div className="space-y-4 relative">
            <div className="space-y-2 relative">
              <Label htmlFor="from" className="text-xs uppercase tracking-widest text-muted-foreground ml-1">
                Départ
              </Label>
              <div className="relative">
                <PlaneTakeoff className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-primary/70" />
                <Input
                  id="from"
                  placeholder="Ex: Marseille, France"
                  value={fromQuery}
                  onChange={(e) => {
                    setFromQuery(e.target.value);
                    if (selectedFrom) setSelectedFrom(null);
                  }}
                  className="pl-10 h-14 bg-white/5 border-white/10 focus:border-primary/50 focus:ring-primary/20 rounded-2xl"
                  autoComplete="off"
                />
              </div>
              {fromSuggestions.length > 0 && !selectedFrom && (
                <div className="absolute z-50 w-full mt-1 bg-card border border-white/10 rounded-xl overflow-hidden shadow-2xl">
                  {fromSuggestions.map((s, i) => (
                    <button
                      key={i}
                      type="button"
                      className="w-full px-4 py-3 text-left text-sm hover:bg-white/10 flex items-center gap-2"
                      onClick={() => {
                        setSelectedFrom(s);
                        setFromQuery(s.name);
                        setFromSuggestions([]);
                      }}
                    >
                      <MapPin className="h-3 w-3 text-primary" />
                      {s.name}
                    </button>
                  ))}
                </div>
              )}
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

            <div className="space-y-2 relative">
              <Label htmlFor="to" className="text-xs uppercase tracking-widest text-muted-foreground ml-1">
                Destination
              </Label>
              <div className="relative">
                <PlaneLanding className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-accent/70" />
                <Input
                  id="to"
                  placeholder="Ex: Agadir, Maroc"
                  value={toQuery}
                  onChange={(e) => {
                    setToQuery(e.target.value);
                    if (selectedTo) setSelectedTo(null);
                  }}
                  className="pl-10 h-14 bg-white/5 border-white/10 focus:border-primary/50 focus:ring-primary/20 rounded-2xl"
                  autoComplete="off"
                />
              </div>
              {toSuggestions.length > 0 && !selectedTo && (
                <div className="absolute z-50 w-full mt-1 bg-card border border-white/10 rounded-xl overflow-hidden shadow-2xl">
                  {toSuggestions.map((s, i) => (
                    <button
                      key={i}
                      type="button"
                      className="w-full px-4 py-3 text-left text-sm hover:bg-white/10 flex items-center gap-2"
                      onClick={() => {
                        setSelectedTo(s);
                        setToQuery(s.name);
                        setToSuggestions([]);
                      }}
                    >
                      <MapPin className="h-3 w-3 text-accent" />
                      {s.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {error && (
            <p className="text-destructive text-xs text-center font-medium animate-pulse">
              {error}
            </p>
          )}

          <Button 
            type="submit" 
            disabled={!selectedFrom || !selectedTo}
            className="w-full h-14 rounded-2xl font-headline text-lg font-bold btn-brilliant flex items-center justify-center gap-2 disabled:opacity-50"
          >
            Tracer l'Itinéraire
            <Sparkles className="h-5 w-5" />
          </Button>
        </form>
      </div>
    </div>
  );
};
