
"use client";

import React from 'react';
import { useCollection, useFirestore, useUser, deleteDocumentNonBlocking } from '@/firebase';
import { collection, query, where, doc } from 'firebase/firestore';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Calendar, Trash2, ChevronRight, Plane, Car, Footprints, Loader2, Clock } from 'lucide-react';
import { useMemoFirebase } from '@/firebase/provider';
import { format } from 'date-fns';
import { fr, enUS, es } from 'date-fns/locale';
import { useTranslation } from '@/lib/language-context';

interface TripDashboardProps {
  onEditTrip: (id: string) => void;
}

export const TripDashboard = ({ onEditTrip }: TripDashboardProps) => {
  const db = useFirestore();
  const { user, isUserLoading: isAuthLoading } = useUser();
  const { t, language } = useTranslation();

  const tripsQuery = useMemoFirebase(() => {
    if (!db || !user?.uid) return null;
    return query(
      collection(db, 'trips'),
      where('ownerId', '==', user.uid)
    );
  }, [db, user?.uid]);

  const { data: trips, isLoading: isDataLoading } = useCollection(tripsQuery);

  const isLoading = isAuthLoading || isDataLoading;

  const dateLocale = language === 'fr' ? fr : language === 'es' ? es : enUS;

  const formatDurationShort = (h: number) => {
    if (h === undefined || h === null || h <= 0) return null;
    const days = Math.floor(h / 24);
    const hours = Math.floor(h % 24);
    const mins = Math.round((h % 1) * 60);
    
    if (days > 0) return `${days}d ${hours}h`;
    if (hours > 0) return `${hours}h ${mins > 0 ? mins + 'm' : ''}`;
    return `${mins}m`;
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center py-20">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-8 w-8 text-primary animate-spin" />
          <p className="text-xs font-bold uppercase tracking-widest text-primary/70">{t('loading_trips')}</p>
        </div>
      </div>
    );
  }

  if (!trips || trips.length === 0) {
    return (
      <div className="glass-card rounded-[3rem] p-12 text-center space-y-6 animate-fade-in-up">
        <div className="h-20 w-20 bg-primary/10 rounded-full flex items-center justify-center mx-auto border border-primary/20">
          <Calendar className="h-10 w-10 text-primary" />
        </div>
        <div className="space-y-2">
          <h2 className="text-2xl font-bold font-headline">{t('no_trips')}</h2>
          <p className="text-muted-foreground max-w-sm mx-auto">
            {t('no_trips_desc')}
          </p>
        </div>
      </div>
    );
  }

  const handleDelete = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (!db) return;
    deleteDocumentNonBlocking(doc(db, 'trips', id));
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-fade-in-up">
      {trips.map((trip) => {
        const remainingHours = trip.steps?.reduce((acc: number, s: any) => 
          acc + (s.completed ? 0 : (Number(s.durationHours) || 0)), 0) || 0;
        const totalSteps = trip.steps?.length || 0;
        const completedSteps = trip.steps?.filter((s: any) => s.completed).length || 0;
        const progress = totalSteps > 0 ? (completedSteps / totalSteps) * 100 : 0;

        return (
          <Card 
            key={trip.id} 
            onClick={() => onEditTrip(trip.id)}
            className="glass-card hover:bg-white/10 transition-all cursor-pointer group border-white/5 relative overflow-hidden p-6 space-y-6"
          >
            <div className="flex justify-between items-start">
              <div className="space-y-1">
                <h3 className="font-headline font-bold text-xl leading-tight truncate max-w-[180px]">
                  {trip.title || t('trip_untitled')}
                </h3>
                <p className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold flex items-center gap-1.5">
                  <Calendar className="h-3 w-3" />
                  {trip.createdAt ? format(new Date(trip.createdAt), 'dd MMMM yyyy', { locale: dateLocale }) : t('date_unknown')}
                </p>
              </div>
              <Button 
                variant="ghost" 
                size="icon" 
                className="h-8 w-8 rounded-full text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                onClick={(e) => handleDelete(e, trip.id)}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="flex -space-x-2">
                    {trip.steps?.slice(0, 3).map((step: any, idx: number) => (
                      <div key={idx} className="h-8 w-8 rounded-full bg-primary/20 border-2 border-background flex items-center justify-center">
                        {step.mode === 'plane' ? <Plane className="h-3 w-3 text-primary" /> : 
                         step.mode === 'car' ? <Car className="h-3 w-3 text-primary" /> : 
                         <Footprints className="h-3 w-3 text-primary" />}
                      </div>
                    ))}
                  </div>
                  <span className="text-xs font-medium text-muted-foreground">
                    {totalSteps} {t('step_prefix').toLowerCase()}{totalSteps > 1 ? 's' : ''}
                  </span>
                </div>
                
                {remainingHours > 0 && (
                  <div className="flex items-center gap-1.5 px-2 py-1 bg-accent/10 rounded-lg border border-accent/20">
                    <Clock className="h-3 w-3 text-accent" />
                    <span className="text-[9px] font-bold text-accent uppercase tracking-tighter">
                      {formatDurationShort(remainingHours)} {t('remaining')}
                    </span>
                  </div>
                )}
              </div>

              <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-primary transition-all duration-500" 
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>

            <div className="flex justify-between items-center pt-2">
              <span className="text-[10px] font-bold uppercase tracking-widest text-primary">
                {completedSteps} / {totalSteps} {t('completed')}
              </span>
              <div className="h-8 w-8 bg-white/5 rounded-xl flex items-center justify-center group-hover:bg-primary/20 group-hover:text-primary transition-colors">
                <ChevronRight className="h-4 w-4" />
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
};
