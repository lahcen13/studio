
"use client";

import React, { useState, useEffect } from 'react';
import { useUser, useAuth, initiateAnonymousSignIn } from '@/firebase';
import { TripDashboard } from '@/components/TripDashboard';
import { TripEditor } from '@/components/TripEditor';
import { Button } from '@/components/ui/button';
import { Sparkles, List, Plus, Loader2, Globe } from 'lucide-react';
import { useTranslation } from '@/lib/language-context';
import { Language } from '@/lib/translations';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export type AppView = 'dashboard' | 'editor' | 'search';

export default function Home() {
  const { user, isUserLoading } = useUser();
  const auth = useAuth();
  const { t, language, setLanguage } = useTranslation();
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
          <div className="flex items-center justify-between w-full sm:w-auto">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 md:h-12 md:w-12 bg-primary/20 rounded-xl md:rounded-2xl flex items-center justify-center border border-primary/30">
                <Sparkles className="h-5 w-5 md:h-6 md:w-6 text-primary" />
              </div>
              <div>
                <h1 className="font-headline text-xl md:text-2xl font-bold tracking-tight">{t('app_title')}</h1>
                <p className="hidden sm:block text-[10px] text-muted-foreground uppercase tracking-widest font-semibold">{t('mission_control')}</p>
              </div>
            </div>

            <div className="sm:hidden">
              <LanguageSwitcher language={language} setLanguage={setLanguage} />
            </div>
          </div>

          <div className="flex items-center gap-4 w-full sm:w-auto">
            <nav className="flex bg-white/5 p-1 rounded-xl md:rounded-2xl border border-white/10 w-full sm:w-auto">
              <Button 
                variant={view === 'dashboard' ? 'secondary' : 'ghost'} 
                className="flex-1 sm:flex-none rounded-lg md:rounded-xl px-4 md:px-6 text-xs md:text-sm"
                onClick={() => setView('dashboard')}
              >
                <List className="h-4 w-4 mr-2" />
                {t('trips')}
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
                {t('new_trip')}
              </Button>
            </nav>
            
            <div className="hidden sm:block">
              <LanguageSwitcher language={language} setLanguage={setLanguage} />
            </div>
          </div>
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
            {t('app_title')} &copy; 2025 | Multi-Modal Journey Planning System
          </p>
        </footer>
      </div>
    </main>
  );
}

function LanguageSwitcher({ language, setLanguage }: { language: Language, setLanguage: (l: Language) => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="rounded-xl border border-white/5 bg-white/5 hover:bg-white/10">
          <Globe className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="glass-card border-white/10 rounded-xl">
        <DropdownMenuItem onClick={() => setLanguage('fr')} className={language === 'fr' ? "bg-primary/20" : ""}>
          Français
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setLanguage('en')} className={language === 'en' ? "bg-primary/20" : ""}>
          English
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setLanguage('es')} className={language === 'es' ? "bg-primary/20" : ""}>
          Español
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
