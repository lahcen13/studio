"use client";

import React, { useState } from 'react';
import { TravelForm, Location, TransportMode } from '@/components/TravelForm';
import { JourneyResult } from '@/components/JourneyResult';

export default function Home() {
  const [view, setView] = useState<'form' | 'result'>('form');
  const [journeyData, setJourneyData] = useState<{ from: Location; to: Location; mode: TransportMode } | null>(null);

  const handleFormSubmit = (data: { from: Location; to: Location; mode: TransportMode }) => {
    setJourneyData(data);
    setView('result');
  };

  const handleEdit = () => {
    setView('form');
  };

  const handleModeChange = (newMode: TransportMode) => {
    if (journeyData) {
      setJourneyData({ ...journeyData, mode: newMode });
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center p-6 relative overflow-hidden">
      <div className="absolute top-[-10%] right-[-10%] w-[500px] h-[500px] bg-primary/20 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] left-[-10%] w-[500px] h-[500px] bg-accent/10 rounded-full blur-[120px] pointer-events-none" />
      
      <div className="w-full max-w-4xl flex items-center justify-center z-10">
        {view === 'form' ? (
          <TravelForm onSubmit={handleFormSubmit} />
        ) : journeyData ? (
          <JourneyResult 
            from={journeyData.from} 
            to={journeyData.to} 
            mode={journeyData.mode}
            onEdit={handleEdit} 
            onModeChange={handleModeChange}
          />
        ) : null}
      </div>

      <footer className="absolute bottom-6 text-center w-full">
        <p className="text-[10px] uppercase tracking-[0.3em] text-muted-foreground font-medium opacity-50">
          StellarPath &copy; 2025 | Géolocalisation Précise Activée
        </p>
      </footer>
    </main>
  );
}
