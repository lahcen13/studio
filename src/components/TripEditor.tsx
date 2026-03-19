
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
  ArrowUp, 
  ArrowDown, 
  Plane, 
  Car, 
  Footprints,
  Save,
  X,
  Loader2
} from 'lucide-react';
import { cn } from '@/lib/utils';
import dynamic from 'next/dynamic';

const JourneyMap = dynamic(
  () => import('./JourneyMap').then((mod) => mod.JourneyMap),
  { ssr: false }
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
}

export const TripEditor = ({ tripId, onClose }: TripEditorProps) => {
  const db = useFirestore();
  const { user } = useUser();
  const [title, setTitle] = useState('');
  const [steps, setSteps] = useState<Step[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Correction : Mémoïser la référence du document pour éviter les boucles de rendu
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

  const handleAddStep = (data: { from: Location; to: Location; mode: TransportMode }) => {
    const newStep: Step = {
      id: Math.random().toString(36).substr(2, 9),
      title: `${data.from.name.split(',')[0]} → ${data.to.name.split(',')[0]}`,
      from: data.from,
      to: data.to,
      mode: data.mode,
      completed: false,
    };
    setSteps([...steps, newStep]);
    setShowForm(false);
  };

  const removeStep = (id: string) => {
    setSteps(steps.filter(s => s.id !== id));
  };

  const toggleStep = (id: string) => {
    setSteps(steps.map(s => s.id === id ? { ...s, completed: !s.completed } : s));
  };

  const moveStep = (index: number, direction: 'up' | 'down') => {
    const newSteps = [...steps];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= newSteps.length) return;
    [newSteps[index], newSteps[targetIndex]] = [newSteps[targetIndex], newSteps[index]];
    setSteps(newSteps);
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
              <h3 className="font-headline font-bold text-base md:text-lg">Étapes</h3>
              <Button size="sm" variant="outline" className="rounded-lg md:rounded-xl h-8 md:h-9 px-3 md:px-4 border-white/10 hover:bg-white/5 text-xs" onClick={() => setShowForm(true)}>
                <Plus className="h-4 w-4 mr-1 md:mr-2" />
                Ajouter
              </Button>
            </div>

            <div className="space-y-2 md:space-y-3">
              {steps.length === 0 ? (
                <div className="border-2 border-dashed border-white/5 rounded-2xl md:rounded-3xl p-6 md:p-8 text-center">
                  <p className="text-xs md:text-sm text-muted-foreground">Aucune étape. Commencez par en ajouter une.</p>
                </div>
              ) : (
                steps.map((step, idx) => (
                  <div 
                    key={step.id} 
                    className={cn(
                      "glass-card p-3 md:p-4 rounded-xl md:rounded-2xl flex items-center gap-3 md:gap-4 group border-white/5 transition-all",
                      step.completed && "opacity-60 grayscale-[0.5]"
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
                      <div className="flex items-center gap-1.5">
                        {step.mode === 'plane' ? <Plane className="h-3 w-3 text-primary" /> : 
                         step.mode === 'car' ? <Car className="h-3 w-3 text-primary" /> : 
                         <Footprints className="h-3 w-3 text-primary" />}
                        <span className="text-[8px] md:text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                          {step.mode === 'plane' ? 'Vol' : step.mode === 'car' ? 'Route' : 'Marche'}
                        </span>
                      </div>
                      <p className="font-bold truncate text-xs md:text-sm">{step.title}</p>
                    </div>

                    <div className="flex items-center gap-0.5 md:gap-1 opacity-100 lg:opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button size="icon" variant="ghost" className="h-7 w-7 md:h-8 md:w-8 rounded-lg" onClick={() => moveStep(idx, 'up')} disabled={idx === 0}>
                        <ArrowUp className="h-3 w-3 md:h-4 md:w-4" />
                      </Button>
                      <Button size="icon" variant="ghost" className="h-7 w-7 md:h-8 md:w-8 rounded-lg" onClick={() => moveStep(idx, 'down')} disabled={idx === steps.length - 1}>
                        <ArrowDown className="h-3 w-3 md:h-4 md:w-4" />
                      </Button>
                      <Button size="icon" variant="ghost" className="h-7 w-7 md:h-8 md:w-8 rounded-lg text-destructive hover:bg-destructive/10" onClick={() => removeStep(step.id)}>
                        <Trash2 className="h-3 w-3 md:h-4 md:w-4" />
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
            <Button className="w-full h-12 md:h-14 rounded-xl md:rounded-2xl btn-brilliant font-bold order-1 sm:order-2" onClick={saveTrip} disabled={isSaving || steps.length === 0}>
              {isSaving ? <Loader2 className="h-5 w-5 animate-spin" /> : <Save className="h-5 w-5 mr-2" />}
              {tripId ? 'Mettre à jour' : 'Enregistrer'}
            </Button>
          </div>
        </div>
      </div>

      <div className="space-y-4 md:space-y-6">
        {showForm ? (
          <div className="animate-fade-in-up">
            <TravelForm onSubmit={handleAddStep} compact />
          </div>
        ) : (
          <div className="glass-card rounded-[1.5rem] md:rounded-[2.5rem] overflow-hidden border-white/10 relative group">
            <div className="h-[250px] md:h-[400px]">
              {steps.length > 0 ? (
                <JourneyMap 
                  from={steps[0].from} 
                  to={steps[steps.length-1].to} 
                  mode={steps[0].mode} 
                />
              ) : (
                <div className="h-full flex flex-col items-center justify-center space-y-4 bg-black/20">
                  <div className="h-10 w-10 md:h-12 md:w-12 rounded-full border-2 border-dashed border-white/20" />
                  <p className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold">Visualisation Globale</p>
                </div>
              )}
            </div>
            <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent pointer-events-none" />
            <div className="absolute bottom-4 md:bottom-8 left-4 md:left-8 right-4 md:right-8 text-center">
              <p className="text-xs md:text-sm font-medium text-white/60">
                La carte s'adapte automatiquement à vos étapes.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
