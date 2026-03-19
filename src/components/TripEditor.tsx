
"use client";

import React, { useState, useEffect } from 'react';
import { useFirestore, useUser, useDoc, setDocumentNonBlocking, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import { TravelForm, Location, TransportMode } from './TravelForm';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { 
  Plus, 
  Trash2, 
  CheckCircle2, 
  Circle, 
  Plane, 
  Car, 
  Footprints,
  Save,
  X,
  Loader2,
  Map as MapIcon,
  Eye,
  EyeOff,
  Palette
} from 'lucide-react';
import { cn } from '@/lib/utils';
import dynamic from 'next/dynamic';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

const JourneyMap = dynamic(
  () => import('./JourneyMap').then((mod) => mod.JourneyMap),
  { 
    ssr: false,
    loading: () => (
      <div className="w-full h-full rounded-[2rem] glass-card flex items-center justify-center min-h-[300px]">
        <Loader2 className="h-6 w-6 text-primary animate-spin" />
      </div>
    )
  }
);

interface TripEditorProps {
  tripId: string | null;
  onClose: () => void;
}

interface Step {
  id: string;
  title: string;
  from: Location;
  to: Location;
  mode: TransportMode;
  completed: boolean;
  hidden?: boolean;
  color?: string;
  path?: [number, number][] | null;
}

const STELLAR_COLORS = [
  '#4A26DE', // Purple (Primary)
  '#46A9FA', // Blue (Accent)
  '#10b981', // Green
  '#f59e0b', // Orange
  '#ec4899', // Pink
  '#06b6d4', // Cyan
  '#8b5cf6', // Violet
  '#f43f5e'  // Rose
];

export const TripEditor = ({ tripId, onClose }: TripEditorProps) => {
  const db = useFirestore();
  const { user } = useUser();
  const [title, setTitle] = useState('');
  const [steps, setSteps] = useState<Step[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isRouteLoading, setIsRouteLoading] = useState(false);

  const tripRef = useMemoFirebase(() => {
    if (!db || !tripId) return null;
    return doc(db, 'trips', tripId);
  }, [db, tripId]);

  const { data: tripData, isLoading: isTripLoading } = useDoc(tripRef);

  useEffect(() => {
    if (tripData) {
      setTitle(tripData.title || '');
      setSteps(tripData.steps || []);
    }
  }, [tripData]);

  const handleAddStep = async (data: { from: Location; to: Location; mode: TransportMode }) => {
    setIsRouteLoading(true);
    let routePath: [number, number][] | null = null;

    if (data.mode !== 'plane') {
      try {
        // Correction de l'URL pour garantir la récupération du tracé géométrique complet
        const profile = data.mode === 'walking' ? 'foot' : 'driving';
        const url = `https://router.project-osrm.org/route/v1/${profile}/${data.from.lon},${data.from.lat};${data.to.lon},${data.to.lat}?overview=full&geometries=geojson`;
        
        const res = await fetch(url);
        if (res.ok) {
          const result = await res.json();
          if (result.routes?.[0]?.geometry?.coordinates) {
            // OSRM renvoie [lon, lat], Leaflet a besoin de [lat, lon]
            routePath = result.routes[0].geometry.coordinates.map((c: any) => [c[1], c[0]]);
          }
        }
      } catch (e) {
        // En cas d'échec, le système se rabattra sur une ligne directe dans JourneyMap
        console.error("Erreur de routage OSRM:", e);
      }
    }

    const colorIndex = steps.length % STELLAR_COLORS.length;
    
    const newStep: Step = {
      id: Math.random().toString(36).substr(2, 9),
      title: `${data.from.name.split(',')[0]} → ${data.to.name.split(',')[0]}`,
      from: data.from,
      to: data.to,
      mode: data.mode,
      completed: false,
      hidden: false,
      color: STELLAR_COLORS[colorIndex],
      path: routePath
    };

    setSteps([...steps, newStep]);
    setShowForm(false);
    setIsRouteLoading(false);
  };

  const removeStep = (id: string) => {
    setSteps(steps.filter(s => s.id !== id));
  };

  const toggleStep = (id: string) => {
    setSteps(steps.map(s => s.id === id ? { ...s, completed: !s.completed } : s));
  };

  const toggleVisibility = (id: string) => {
    setSteps(steps.map(s => s.id === id ? { ...s, hidden: !s.hidden } : s));
  };

  const updateStepColor = (id: string, color: string) => {
    setSteps(steps.map(s => s.id === id ? { ...s, color } : s));
  };

  const saveTrip = () => {
    if (!db || !user) return;
    setIsSaving(true);
    const id = tripId || Math.random().toString(36).substr(2, 9);
    const data = {
      id,
      title: title || "Mon Voyage Stellaire",
      ownerId: user.uid,
      steps,
      createdAt: tripData?.createdAt || new Date().toISOString(),
    };

    setDocumentNonBlocking(doc(db, 'trips', id), data, { merge: true });
    
    setTimeout(() => {
      setIsSaving(false);
      onClose();
    }, 500);
  };

  if (isTripLoading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="h-8 w-8 text-primary animate-spin" />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-8 items-start animate-fade-in-up">
      <div className="space-y-4 md:space-y-6">
        <div className="glass-card p-5 md:p-8 rounded-[1.5rem] md:rounded-[2.5rem] space-y-4 md:space-y-6">
          <div className="space-y-1 md:space-y-2">
            <Label className="text-[9px] md:text-[10px] uppercase tracking-[0.2em] md:tracking-[0.3em] text-muted-foreground ml-1">Nom du Voyage</Label>
            <Input 
              value={title} 
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: Tour d'Europe 2025"
              className="h-12 md:h-14 bg-white/5 border-white/10 text-lg md:text-xl font-headline font-bold rounded-xl md:rounded-2xl focus:ring-primary/20"
            />
          </div>

          <div className="space-y-3 md:space-y-4">
            <div className="flex justify-between items-center px-1">
              <h3 className="font-headline font-bold text-base md:text-lg">Étapes du Périple</h3>
              <Button size="sm" variant="outline" className="rounded-lg md:rounded-xl h-8 md:h-9 px-3 md:px-4 border-white/10 hover:bg-white/5 text-xs" onClick={() => setShowForm(true)} disabled={isRouteLoading}>
                {isRouteLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4 mr-1 md:mr-2" />}
                Ajouter
              </Button>
            </div>

            <div className="space-y-2 md:space-y-3 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
              {steps.length === 0 ? (
                <div className="border-2 border-dashed border-white/5 rounded-2xl md:rounded-3xl p-6 md:p-8 text-center bg-white/2">
                  <p className="text-xs md:text-sm text-muted-foreground">Aucune étape. Commencez par en ajouter une pour visualiser votre trajet.</p>
                </div>
              ) : (
                steps.map((step) => (
                  <div 
                    key={step.id} 
                    className={cn(
                      "glass-card p-3 md:p-4 rounded-xl md:rounded-2xl flex items-center gap-3 md:gap-4 group border-white/5 transition-all",
                      step.completed && "opacity-50 grayscale-[0.8] bg-white/2"
                    )}
                  >
                    <button onClick={() => toggleStep(step.id)} className="shrink-0 transition-transform active:scale-90">
                      {step.completed ? (
                        <CheckCircle2 className="h-5 w-5 md:h-6 md:w-6 text-primary fill-primary/10" />
                      ) : (
                        <Circle className="h-5 w-5 md:h-6 md:w-6 text-muted-foreground" />
                      )}
                    </button>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 mb-0.5">
                        {step.mode === 'plane' ? <Plane className="h-3 w-3" style={{ color: step.completed ? undefined : step.color }} /> : 
                         step.mode === 'car' ? <Car className="h-3 w-3" style={{ color: step.completed ? undefined : step.color }} /> : 
                         <Footprints className="h-3 w-3" style={{ color: step.completed ? undefined : step.color }} />}
                        <span className={cn(
                          "text-[8px] md:text-[9px] font-bold uppercase tracking-widest",
                          step.completed ? "text-muted-foreground" : ""
                        )} style={{ color: step.completed ? undefined : step.color }}>
                          {step.completed ? 'Mission Accomplie' : 
                           step.mode === 'plane' ? 'Saut Aérien' : 
                           step.mode === 'car' ? 'Transit Routier' : 
                           'Exploration Pédestre'}
                        </span>
                      </div>
                      <p className="font-bold truncate text-xs md:text-sm">{step.title}</p>
                    </div>

                    <div className="flex items-center gap-1 opacity-100 lg:opacity-0 group-hover:opacity-100 transition-opacity">
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button size="icon" variant="ghost" className="h-8 w-8 rounded-lg" disabled={step.completed}>
                            <div className="h-4 w-4 rounded-full border border-white/20" style={{ backgroundColor: step.completed ? '#6b7280' : step.color }} />
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-40 p-2 glass-card border-white/10 rounded-xl">
                          <div className="grid grid-cols-4 gap-2">
                            {STELLAR_COLORS.map((c) => (
                              <button
                                key={c}
                                className={cn(
                                  "h-6 w-6 rounded-full border border-white/10 transition-transform hover:scale-110",
                                  step.color === c && "ring-2 ring-primary ring-offset-2 ring-offset-background"
                                )}
                                style={{ backgroundColor: c }}
                                onClick={() => updateStepColor(step.id, c)}
                              />
                            ))}
                          </div>
                        </PopoverContent>
                      </Popover>

                      <Button size="icon" variant="ghost" className="h-8 w-8 rounded-lg" onClick={() => toggleVisibility(step.id)}>
                        {step.hidden ? <EyeOff className="h-4 w-4 text-muted-foreground" /> : <Eye className="h-4 w-4 text-primary" />}
                      </Button>
                      <Button size="icon" variant="ghost" className="h-8 w-8 rounded-lg text-destructive hover:bg-destructive/10" onClick={() => removeStep(step.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-3 md:pt-4 border-t border-white/5">
            <Button variant="outline" className="w-full h-12 md:h-14 rounded-xl md:rounded-2xl border-white/10 order-2 sm:order-1" onClick={onClose}>
              <X className="h-4 w-4 mr-2" />
              Annuler
            </Button>
            <Button className="w-full h-12 md:h-14 rounded-xl md:rounded-2xl btn-brilliant font-bold order-1 sm:order-2" onClick={saveTrip} disabled={isSaving || steps.length === 0 || isRouteLoading}>
              {isSaving ? <Loader2 className="h-5 w-5 animate-spin" /> : <Save className="h-5 w-5 mr-2" />}
              {tripId ? 'Mettre à jour' : 'Enregistrer le Voyage'}
            </Button>
          </div>
        </div>
      </div>

      <div className="space-y-4 md:space-y-6 lg:sticky lg:top-8">
        {showForm ? (
          <div className="animate-fade-in-up">
            <TravelForm onSubmit={handleAddStep} compact />
            <Button 
              variant="ghost" 
              className="w-full mt-4 text-muted-foreground hover:text-white"
              onClick={() => setShowForm(false)}
            >
              <X className="h-4 w-4 mr-2" />
              Fermer le formulaire
            </Button>
          </div>
        ) : (
          <div className="glass-card rounded-[1.5rem] md:rounded-[2.5rem] overflow-hidden border-white/10 relative group h-[400px] md:h-[600px]">
            <JourneyMap steps={steps} />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-background/80 to-transparent p-6 pointer-events-none text-center">
              <div className="flex items-center justify-center gap-2 text-white/60">
                <MapIcon className="h-4 w-4" />
                <p className="text-[10px] md:text-xs font-medium uppercase tracking-[0.2em]">
                  Vue Globale de l'Itinéraire
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
