
"use client";

import React, { useState, useEffect, useMemo } from 'react';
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
  Clock,
  GripVertical
} from 'lucide-react';
import { cn } from '@/lib/utils';
import dynamic from 'next/dynamic';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

// Dnd Kit Imports
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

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

interface PathPoint {
  lat: number;
  lon: number;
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
  durationHours: number;
  path?: PathPoint[] | null;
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

const PORTS = [
  { name: "Marseille", lat: 43.2965, lon: 5.3698 },
  { name: "Nice", lat: 43.6961, lon: 7.2717 },
  { name: "Barcelone", lat: 41.3851, lon: 2.1734 },
  { name: "Valence", lat: 39.4699, lon: -0.3763 },
  { name: "Almeria", lat: 36.8340, lon: -2.4637 },
  { name: "Algésiras", lat: 36.1248, lon: -5.4491 },
  { name: "Tanger Med", lat: 35.7927, lon: -5.8112 },
  { name: "Alger", lat: 36.7538, lon: 3.0588 },
  { name: "Oran", lat: 35.6987, lon: -0.6359 },
  { name: "Tunis", lat: 36.8065, lon: 10.1815 },
];

const FERRY_LINES = [
  { from: "Marseille", to: "Alger", duration: 20 },
  { from: "Marseille", to: "Tunis", duration: 22 },
  { from: "Algésiras", to: "Tanger Med", duration: 1.5 },
  { from: "Almeria", to: "Oran", duration: 8 },
  { from: "Barcelone", to: "Alger", duration: 14 },
  { from: "Nice", to: "Alger", duration: 24 },
];

interface SortableStepProps {
  step: Step;
  index: number;
  toggleStep: (id: string) => void;
  toggleVisibility: (id: string) => void;
  removeStep: (id: string) => void;
  updateStepColor: (id: string, color: string) => void;
  formatDuration: (h: number) => string;
}

function SortableStep({ 
  step, 
  index,
  toggleStep, 
  toggleVisibility, 
  removeStep, 
  updateStepColor, 
  formatDuration 
}: SortableStepProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id: step.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 50 : undefined,
  };

  return (
    <div 
      ref={setNodeRef}
      style={style}
      className={cn(
        "glass-card p-3 md:p-4 rounded-xl md:rounded-2xl flex items-center gap-3 md:gap-4 group border-white/5 transition-all",
        step.completed && "opacity-50 grayscale-[0.8] bg-white/2",
        isDragging && "opacity-80 scale-[1.02] shadow-2xl border-primary/50"
      )}
    >
      <div 
        {...attributes} 
        {...listeners} 
        className="cursor-grab active:cursor-grabbing p-1 hover:bg-white/10 rounded-lg text-muted-foreground transition-colors shrink-0"
      >
        <GripVertical className="h-4 w-4" />
      </div>

      <button onClick={() => toggleStep(step.id)} className="shrink-0 transition-transform active:scale-90">
        {step.completed ? (
          <CheckCircle2 className="h-5 w-5 md:h-6 md:w-6 text-primary fill-primary/10" />
        ) : (
          <Circle className="h-5 w-5 md:h-6 md:w-6 text-muted-foreground" />
        )}
      </button>

      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-1.5 mb-0.5">
          <div className="flex items-center gap-2">
            <div className="flex items-center justify-center h-5 w-5 rounded-full bg-white/10 text-[9px] font-bold" style={{ color: step.completed ? undefined : step.color, borderColor: step.completed ? undefined : step.color + '40', borderStyle: 'solid', borderWidth: '1px' }}>
              {index + 1}
            </div>
            <div className="flex items-center gap-1.5">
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
          </div>
          <span className="text-[9px] font-bold text-muted-foreground flex items-center gap-1">
            <Clock className="h-2.5 w-2.5" />
            {formatDuration(step.durationHours)}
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
  );
}

interface TripEditorProps {
  tripId: string | null;
  onClose: () => void;
}

export const TripEditor = ({ tripId, onClose }: TripEditorProps) => {
  const db = useFirestore();
  const { user } = useUser();
  const [title, setTitle] = useState('');
  const [steps, setSteps] = useState<Step[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isRouteLoading, setIsRouteLoading] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const tripRef = useMemoFirebase(() => {
    if (!db || !tripId) return null;
    return doc(db, 'trips', tripId);
  }, [db, tripId]);

  const { data: tripData, isLoading: isTripLoading } = useDoc(tripRef);

  const getDist = (l1: {lat: number, lon: number}, l2: {lat: number, lon: number}) => {
    const R = 6371;
    const dLat = (l2.lat - l1.lat) * Math.PI / 180;
    const dLon = (l2.lon - l1.lon) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) + Math.cos(l1.lat * Math.PI / 180) * Math.cos(l2.lat * Math.PI / 180) * Math.sin(dLon/2) * Math.sin(dLon/2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  };

  const calculateSimpleDuration = (from: Location, to: Location, mode: TransportMode): number => {
    const directDist = getDist(from, to);
    if (mode === 'plane') return directDist / 850;
    const speed = mode === 'walking' ? 5 : 90;
    return (directDist * 1.2) / speed;
  };

  const sanitizePath = (path: any): PathPoint[] | null => {
    if (!path || !Array.isArray(path)) return null;
    return path.map(p => {
      if (Array.isArray(p)) return { lat: p[0], lon: p[1] };
      return { lat: Number(p.lat), lon: Number(p.lon) };
    });
  };

  useEffect(() => {
    if (tripData) {
      setTitle(tripData.title || '');
      const loadedSteps = (tripData.steps || []).map((s: any) => ({
        ...s,
        path: sanitizePath(s.path),
        durationHours: typeof s.durationHours === 'number' ? s.durationHours : calculateSimpleDuration(s.from, s.to, s.mode)
      }));
      setSteps(loadedSteps);
    }
  }, [tripData]);

  const calculateDuration = async (from: Location, to: Location, mode: TransportMode): Promise<{ duration: number, path: PathPoint[] | null }> => {
    const directDist = getDist(from, to);
    const speed = mode === 'walking' ? 5 : 90;
    const directTimeEstimate = (directDist * 1.3) / speed;

    if (mode === 'plane') {
      return { duration: directDist / 850, path: null };
    }

    const profile = mode === 'walking' ? 'walking' : 'driving';
    
    try {
      const url = `https://router.project-osrm.org/route/v1/${profile}/${from.lon},${from.lat};${to.lon},${to.lat}?overview=full&geometries=geojson`;
      const res = await fetch(url);
      const data = await res.json();

      if (data.routes?.[0] && data.routes[0].distance < directDist * 3000) {
        const path = data.routes[0].geometry.coordinates.map((c: any) => ({ lat: c[1], lon: c[0] }));
        return { duration: (data.routes[0].distance / 1000) / speed, path };
      } 
    } catch (e) {
      console.warn("OSRM direct route failed, checking maritime or direct fallback", e);
    }
    
    // Tentative maritime UNIQUEMENT si la distance est grande ou si le trajet direct échoue
    let bestOption = null;
    let minTotalTime = Infinity;

    // Seuil arbitraire : ne pas proposer de ferry si le trajet direct estimé est court (< 5h)
    if (directTimeEstimate > 5) {
      for (const line of FERRY_LINES) {
        const p1 = PORTS.find(p => p.name === line.from)!;
        const p2 = PORTS.find(p => p.name === line.to)!;
        for (const pair of [{start: p1, end: p2, dur: line.duration}, {start: p2, end: p1, dur: line.duration}]) {
          const time = (getDist(from, pair.start) / speed) + pair.dur + (getDist(pair.end, to) / speed);
          // On ne retient le maritime que s'il est significativement meilleur que l'estimation directe
          if (time < minTotalTime && time < directTimeEstimate * 0.8) {
            minTotalTime = time;
            bestOption = pair;
          }
        }
      }
    }

    if (bestOption) {
      try {
        const r1 = await fetch(`https://router.project-osrm.org/route/v1/${profile}/${from.lon},${from.lat};${bestOption.start.lon},${bestOption.start.lat}?overview=full&geometries=geojson`);
        const d1 = await r1.json();
        const r2 = await fetch(`https://router.project-osrm.org/route/v1/${profile}/${bestOption.end.lon},${bestOption.end.lat};${to.lon},${to.lat}?overview=full&geometries=geojson`);
        const d2 = await r2.json();
        
        let fullPath = null;
        if (d1.routes?.[0] && d2.routes?.[0]) {
          fullPath = [
            ...d1.routes[0].geometry.coordinates.map((c: any) => ({ lat: c[1], lon: c[0] })),
            { lat: bestOption.start.lat, lon: bestOption.start.lon },
            { lat: bestOption.end.lat, lon: bestOption.end.lon },
            ...d2.routes[0].geometry.coordinates.map((c: any) => ({ lat: c[1], lon: c[0] }))
          ];
        }
        return { duration: minTotalTime, path: fullPath };
      } catch (e) {
        console.error("Maritime routing fetch error", e);
      }
    }
    
    return { duration: directTimeEstimate, path: [{lat: from.lat, lon: from.lon}, {lat: to.lat, lon: to.lon}] };
  };

  const formatDuration = (h: number) => {
    if (h === undefined || h === null || isNaN(h)) return "0h 00m";
    const days = Math.floor(h / 24);
    const hours = Math.floor(h % 24);
    const mins = Math.round((h % 1) * 60);
    return `${days > 0 ? days + 'j ' : ''}${hours}h ${mins.toString().padStart(2, '0')}m`;
  };

  const handleAddStep = async (data: { from: Location; to: Location; mode: TransportMode }) => {
    setIsRouteLoading(true);
    const { duration, path } = await calculateDuration(data.from, data.to, data.mode);
    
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
      durationHours: Number(duration) || 0,
      path: sanitizePath(path)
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

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (active.id !== over?.id) {
      setSteps((items) => {
        const oldIndex = items.findIndex((item) => item.id === active.id);
        const newIndex = items.findIndex((item) => item.id === over?.id);
        return arrayMove(items, oldIndex, newIndex);
      });
    }
  };

  const saveTrip = () => {
    if (!db || !user) return;
    setIsSaving(true);
    const id = tripId || Math.random().toString(36).substr(2, 9);
    
    const serializedSteps = steps.map(s => ({
      ...s,
      path: sanitizePath(s.path)
    }));

    const data = {
      id,
      title: title || "Mon Voyage Stellaire",
      ownerId: user.uid,
      steps: serializedSteps,
      createdAt: tripData?.createdAt || new Date().toISOString(),
    };

    setDocumentNonBlocking(doc(db, 'trips', id), data, { merge: true });
    
    setTimeout(() => {
      setIsSaving(false);
      onClose();
    }, 500);
  };

  const totalDuration = useMemo(() => steps.reduce((acc, s) => acc + (Number(s.durationHours) || 0), 0), [steps]);
  const remainingDuration = useMemo(() => steps.reduce((acc, s) => acc + (s.completed ? 0 : (Number(s.durationHours) || 0)), 0), [steps]);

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
          <div className="flex flex-col sm:flex-row justify-between gap-4">
            <div className="space-y-1 md:space-y-2 flex-1">
              <Label className="text-[9px] md:text-[10px] uppercase tracking-[0.2em] md:tracking-[0.3em] text-muted-foreground ml-1">Nom du Voyage</Label>
              <Input 
                value={title} 
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex: Tour d'Europe 2025"
                className="h-12 md:h-14 bg-white/5 border-white/10 text-lg md:text-xl font-headline font-bold rounded-xl md:rounded-2xl focus:ring-primary/20"
              />
            </div>
            
            <div className="flex gap-2 sm:pt-6">
              <div className="glass-card px-4 py-2 rounded-2xl flex flex-col justify-center min-w-[100px]">
                <span className="text-[8px] uppercase tracking-widest text-muted-foreground font-bold">Total</span>
                <span className="text-xs font-bold font-headline text-primary">{formatDuration(totalDuration)}</span>
              </div>
              <div className="glass-card px-4 py-2 rounded-2xl flex flex-col justify-center min-w-[100px]">
                <span className="text-[8px] uppercase tracking-widest text-muted-foreground font-bold">Restant</span>
                <span className="text-xs font-bold font-headline text-accent">{formatDuration(remainingDuration)}</span>
              </div>
            </div>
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
                <DndContext 
                  sensors={sensors}
                  collisionDetection={closestCenter}
                  onDragEnd={handleDragEnd}
                >
                  <SortableContext 
                    items={steps.map(s => s.id)}
                    strategy={verticalListSortingStrategy}
                  >
                    <div className="space-y-2 md:space-y-3">
                      {steps.map((step, idx) => (
                        <SortableStep 
                          key={step.id}
                          step={step}
                          index={idx}
                          toggleStep={toggleStep}
                          toggleVisibility={toggleVisibility}
                          removeStep={removeStep}
                          updateStepColor={updateStepColor}
                          formatDuration={formatDuration}
                        />
                      ))}
                    </div>
                  </SortableContext>
                </DndContext>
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
