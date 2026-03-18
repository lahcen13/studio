
"use client";

import React, { useState } from 'react';
import { TravelForm } from '@/components/TravelForm';
import { JourneyResult } from '@/components/JourneyResult';

export default function Home() {
  const [view, setView] = useState<'form' | 'result'>('form');
  const [journeyData, setJourneyData] = useState({ from: '', to: '' });

  const handleFormSubmit = (data: { from: string; to: string }) => {
    setJourneyData(data);
    setView('result');
  };

  const handleEdit = () => {
    setView('form');
  };

  return (
    <main className="min-h-screen flex items-center justify-center p-6 relative overflow-hidden">
      {/* Dynamic Background Elements */}
      <div className="absolute top-[-10%] right-[-10%] w-[500px] h-[500px] bg-primary/20 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] left-[-10%] w-[500px] h-[500px] bg-accent/10 rounded-full blur-[120px] pointer-events-none" />
      
      <div className="w-full max-w-4xl flex items-center justify-center z-10">
        {view === 'form' ? (
          <TravelForm onSubmit={handleFormSubmit} />
        ) : (
          <JourneyResult 
            from={journeyData.from} 
            to={journeyData.to} 
            onEdit={handleEdit} 
          />
        )}
      </div>

      <footer className="absolute bottom-6 text-center w-full">
        <p className="text-[10px] uppercase tracking-[0.3em] text-muted-foreground font-medium opacity-50">
          StellarPath &copy; 2025 | Interstellar Travel Experience
        </p>
      </footer>
    </main>
  );
}
