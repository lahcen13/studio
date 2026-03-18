
"use client";

import React, { useMemo } from 'react';
import Image from 'next/image';
import { PlaceHolderImages } from '@/lib/placeholder-images';

interface JourneyMapProps {
  from: string;
  to: string;
}

export const JourneyMap = ({ from, to }: JourneyMapProps) => {
  const mapImage = PlaceHolderImages.find(img => img.id === 'world-map-tech');

  // Helper to generate consistent coordinates based on city names for the prototype
  const getCoords = (name: string) => {
    let hash = 0;
    const cleanName = name.toLowerCase().trim();
    for (let i = 0; i < cleanName.length; i++) {
      hash = cleanName.charCodeAt(i) + ((hash << 5) - hash);
    }
    // Map to percentages within a safe viewing area
    const x = Math.abs(hash % 70) + 15; // 15% to 85%
    const y = Math.abs((hash >> 8) % 50) + 25; // 25% to 75%
    return { x, y };
  };

  const startCoords = useMemo(() => getCoords(from), [from]);
  const endCoords = useMemo(() => getCoords(to), [to]);

  // Calculate the arc path
  const pathD = useMemo(() => {
    const dx = endCoords.x - startCoords.x;
    const dy = endCoords.y - startCoords.y;
    const midX = (startCoords.x + endCoords.x) / 2;
    const midY = (startCoords.y + endCoords.y) / 2 - Math.abs(dx) * 0.2 - 10; // Lift the arc
    return `M ${startCoords.x},${startCoords.y} Q ${midX},${midY} ${endCoords.x},${endCoords.y}`;
  }, [startCoords, endCoords]);

  return (
    <div className="relative w-full aspect-[16/9] rounded-[2rem] overflow-hidden glass-card border-white/10 group">
      {/* Map Background */}
      {mapImage && (
        <Image
          src={mapImage.imageUrl}
          alt="World Map"
          fill
          className="object-cover opacity-40 mix-blend-luminosity grayscale group-hover:scale-105 transition-transform duration-[10s] ease-linear"
          data-ai-hint={mapImage.imageHint}
        />
      )}
      
      {/* Grid Overlay */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.05)_1px,transparent_1px)] bg-[size:40px_40px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_80%)]" />

      {/* SVG Overlay for the Route */}
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full z-10"
      >
        <defs>
          <linearGradient id="route-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="hsl(var(--primary))" />
            <stop offset="100%" stopColor="hsl(var(--accent))" />
          </linearGradient>
          <filter id="glow">
            <feGaussianBlur stdDeviation="1.5" result="coloredBlur" />
            <feMerge>
              <feMergeNode in="coloredBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* The Animated Path */}
        <path
          d={pathD}
          fill="transparent"
          stroke="url(#route-gradient)"
          strokeWidth="0.8"
          strokeDasharray="200"
          strokeDashoffset="200"
          className="animate-path-draw"
          style={{ filter: 'url(#glow)' }}
        />

        {/* Start Point */}
        <circle
          cx={startCoords.x}
          cy={startCoords.y}
          r="1.2"
          className="fill-primary animate-pulse"
          style={{ filter: 'url(#glow)' }}
        />
        
        {/* End Point */}
        <circle
          cx={endCoords.x}
          cy={endCoords.y}
          r="1.2"
          className="fill-accent animate-pulse"
          style={{ filter: 'url(#glow)' }}
        />
      </svg>

      {/* City Labels on Map */}
      <div 
        className="absolute z-20 pointer-events-none"
        style={{ left: `${startCoords.x}%`, top: `${startCoords.y + 4}%`, transform: 'translateX(-50%)' }}
      >
        <span className="text-[10px] font-bold uppercase tracking-widest text-primary bg-black/40 px-2 py-0.5 rounded-full backdrop-blur-sm border border-primary/20 whitespace-nowrap">
          {from}
        </span>
      </div>
      <div 
        className="absolute z-20 pointer-events-none"
        style={{ left: `${endCoords.x}%`, top: `${endCoords.y + 4}%`, transform: 'translateX(-50%)' }}
      >
        <span className="text-[10px] font-bold uppercase tracking-widest text-accent bg-black/40 px-2 py-0.5 rounded-full backdrop-blur-sm border border-accent/20 whitespace-nowrap">
          {to}
        </span>
      </div>
    </div>
  );
};
