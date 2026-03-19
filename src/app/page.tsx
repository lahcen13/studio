
"use client";

import React, { useState, useEffect } from 'react';
import { useUser, useAuth, initiateAnonymousSignIn } from '@/firebase';
import { TripDashboard } from '@/components/TripDashboard';
import { TripEditor } from '@/components/TripEditor';
import { Button } from '@/components/ui/button';
import { Sparkles, Map, List, Plus, Loader2 } from 'lucide-react';

export type AppView = 'dashboard' | 'editor' | 'search';

export default function Home() {
  const { user, isUserLoading } = useUser();
  const auth = useAuth();
  const [view, setView] = useState<AppView>('dashboard');
  const [activeTripId, setActiveTripId] = useState<string | null>(null);

  useEffect(() => {
    if (!isUserLoading && !user && auth) {
      initiateAnonymousSignIn(auth);
    }
  }, [user, isUserLoading, auth]);

  if (isUserLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 text-primary animate-spin" />
      </div>
    );
  }

  return (
    <main className="min-h-screen p-3 md:p-8 relative">
      <div className="absolute top-[-10%] right-[-10%] w-[500px] h-[500px] bg-primary/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] left-[-10%] w-[500px] h-[500px] bg-accent/5 rounded-full blur-[120px] pointer-events-none" />

      <div className="max-w-6xl mx-auto space-y-4 md:space-y-8 z-10 relative">
        <header className="flex flex-col sm:flex-row justify-between items-center gap-4 glass-card p-4 md:p-6 rounded-[1.5rem] md:rounded-[2rem]">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 md:h-12 md:w-12 bg-primary/20 rounded-xl md:rounded-2xl flex items-center justify-center border border-primary/30">
              <Sparkles className="h-5 w-5 md:h-6 md:w-6 text-primary" />
            </div>
            <div>
              <h1 className="font-headline text-xl md:text-2xl font-bold tracking-tight">StellarPath</h1>
              <p className="hidden sm:block text-[10px] text-muted-foreground uppercase tracking-widest font-semibold">Mission Control</p>
            </div>
          </div>

          <nav className="flex bg-white/5 p-1 rounded-xl md:rounded-2xl border border-white/10 w-full sm:w-auto">
            <Button 
              variant={view === 'dashboard' ? 'secondary' : 'ghost'} 
              className="flex-1 sm:flex-none rounded-lg md:rounded-xl px-4 md:px-6 text-xs md:text-sm"
              onClick={() => setView('dashboard')}
            >
              <List className="h-4 w-4 mr-2" />
              Voyages
            </Button>
            <Button 
              variant={view === 'editor' ? 'secondary' : 'ghost'} 
              className="flex-1 sm:flex-none rounded-lg md:rounded-xl px-4 md:px-6 text-xs md:text-sm"
              onClick={() => {
                setActiveTripId(null);
                setView('editor');
              }}
            >
              <Plus className="h-4 w-4 mr-2" />
              Nouveau
            </Button>
          </nav>
        </header>

        <div className="min-h-[60vh]">
          {view === 'dashboard' && (
            <TripDashboard 
              onEditTrip={(id) => {
                setActiveTripId(id);
                setView('editor');
              }} 
            />
          )}
          {view === 'editor' && (
            <TripEditor 
              tripId={activeTripId} 
              onClose={() => setView('dashboard')} 
            />
          )}
        </div>

        <footer className="text-center py-6 md:py-8">
          <p className="text-[8px] md:text-[10px] uppercase tracking-[0.2em] md:tracking-[0.3em] text-muted-foreground font-medium opacity-50">
            StellarPath &copy; 2025 | Système de Planification Multi-Modale
          </p>
        </footer>
      </div>
    </main>
  );
}
