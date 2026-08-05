import React, { useState, useEffect, useRef, useCallback } from 'react';
import { MOCK_ENTRIES } from '@/data/mock-data';
import { Link } from 'wouter';

type ImagePhase = 'normal' | 'falling' | 'returning' | 'restored' | 'gone';

interface FallingRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

// The archival image content — rendered in both the original card slot and the floating clone
function ArchivalImageContent() {
  return (
    <div className="w-full h-full flex flex-col items-center justify-center relative overflow-hidden"
      style={{
        border: '1px solid rgba(0,0,0,0.12)',
        backgroundColor: 'hsl(var(--muted) / 0.25)',
      }}
    >
      {/* Subtle grain texture via SVG */}
      <div
        className="absolute inset-0 opacity-[0.035]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='300'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='300' height='300' filter='url(%23noise)' opacity='1'/%3E%3C/svg%3E")`,
          backgroundRepeat: 'repeat',
          backgroundSize: '200px 200px',
        }}
      />
      {/* Faint horizontal line — like a scan artifact */}
      <div
        className="absolute w-full"
        style={{
          top: '38%',
          height: '1px',
          backgroundColor: 'rgba(0,0,0,0.06)',
        }}
      />
      <span
        className="font-sans relative z-10"
        style={{
          fontSize: '9px',
          letterSpacing: '0.22em',
          textTransform: 'uppercase',
          color: 'hsl(var(--muted-foreground) / 0.45)',
        }}
      >
        Document 44-A
      </span>
    </div>
  );
}

export default function Home() {
  const featuredEntry = MOCK_ENTRIES[0];
  const recentEntries = MOCK_ENTRIES.slice(1, 4);

  // --- Letter tilt state (permanent after 6s, persists across navigation) ---
  const [letterTilted, setLetterTilted] = useState(
    () => sessionStorage.getItem('tlw-c-tilted') === '1'
  );

  // --- Image fall state ---
  const [imagePhase, setImagePhase] = useState<ImagePhase>('normal');
  const [showNote, setShowNote] = useState(false);
  const [fallingRect, setFallingRect] = useState<FallingRect | null>(null);
  const [fallingY, setFallingY] = useState(0);

  // Refs to avoid stale closures in RAF loops
  const imageRef = useRef<HTMLDivElement>(null);
  const phaseRef = useRef<ImagePhase>('normal');
  const velocityRef = useRef(0);
  const currentYRef = useRef(0);
  const rafRef = useRef<number | undefined>(undefined);

  // Keep phaseRef in sync
  phaseRef.current = imagePhase;

  // Gravity fall loop
  const startGravity = useCallback(() => {
    velocityRef.current = 0;
    currentYRef.current = 0;

    const loop = () => {
      if (phaseRef.current !== 'falling') return;

      // Acceleration: starts slow, builds naturally
      velocityRef.current += 0.22;
      currentYRef.current += velocityRef.current;
      setFallingY(currentYRef.current);

      // Check if it has passed off-screen
      const rect = imageRef.current?.getBoundingClientRect();
      const screenBottom = window.innerHeight;
      if (rect && rect.top + currentYRef.current > screenBottom + 80) {
        setImagePhase('gone');
        return;
      }

      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);
  }, []);

  useEffect(() => {
    // 6 seconds: permanently tilt the "C" in Cartography (skip if already damaged)
    const glitchTimer = !sessionStorage.getItem('tlw-c-tilted') ? setTimeout(() => {
      sessionStorage.setItem('tlw-c-tilted', '1');
      setLetterTilted(true);
    }, 6000) : undefined;

    // 9 seconds: the image detaches
    const fallTimer = setTimeout(() => {
      if (!imageRef.current) return;
      const rect = imageRef.current.getBoundingClientRect();
      setFallingRect({
        left: rect.left,
        top: rect.top,
        width: rect.width,
        height: rect.height,
      });
      setFallingY(0);
      setImagePhase('falling');
      // startGravity runs in next tick so state has flushed
      requestAnimationFrame(() => startGravity());
    }, 9000);

    return () => {
      clearTimeout(glitchTimer);
      clearTimeout(fallTimer);
      if (rafRef.current !== undefined) cancelAnimationFrame(rafRef.current);
    };
  }, [startGravity]);

  const handleFallingClick = useCallback(() => {
    if (phaseRef.current !== 'falling') return;

    // Stop the fall loop immediately
    if (rafRef.current !== undefined) cancelAnimationFrame(rafRef.current);
    setImagePhase('returning');

    const capturedY = currentYRef.current;
    const duration = 1100; // ms — measured, deliberate
    const startTime = performance.now();

    const returnLoop = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(elapsed / duration, 1);
      // Ease-out cubic — decelerates smoothly to rest
      const eased = 1 - Math.pow(1 - t, 3);
      currentYRef.current = capturedY * (1 - eased);
      setFallingY(currentYRef.current);

      if (t < 1) {
        rafRef.current = requestAnimationFrame(returnLoop);
      } else {
        currentYRef.current = 0;
        setFallingY(0);
        setImagePhase('restored');
        setShowNote(true);
      }
    };

    rafRef.current = requestAnimationFrame(returnLoop);
  }, []);

  // Original image is visible only in 'normal' and 'restored' states
  const originalVisible = imagePhase === 'normal' || imagePhase === 'restored';

  // Falling clone transform: slight rotation and rightward drift as it falls — physical, not theatrical
  const fallingRotation = Math.min(fallingY * 0.012, 2.2);
  const fallingDrift = Math.min(fallingY * 0.035, 22);

  return (
    <div className="animate-in fade-in duration-1000" data-testid="page-home">

      {/* Featured Entry */}
      <section className="mb-24 md:mb-40" data-testid="featured-entry">
        <div className="max-w-3xl">
          <p
            className="font-sans text-xs tracking-widest uppercase mb-6"
            style={{ color: 'hsl(var(--muted-foreground))' }}
            data-testid="featured-date"
          >
            {featuredEntry.date} &mdash; Featured
          </p>
          <Link href="/archive" className="group block">
            <h2
              className="text-4xl md:text-6xl leading-[1.1] mb-8"
              style={{ color: 'hsl(var(--foreground))' }}
              data-testid="featured-title"
            >
              {/* Split around the glitched letter "C" in "Cartography" */}
              The{' '}
              <span
                style={{
                  display: 'inline-block',
                  transformOrigin: 'center bottom',
                  transform: letterTilted ? 'rotate(75deg)' : 'rotate(0deg)',
                  transition: 'transform 300ms ease-out',
                }}
              >
                C
              </span>
              artography of Silence
            </h2>
          </Link>
          <p
            className="text-lg md:text-xl leading-relaxed font-serif mb-8"
            style={{ color: 'hsl(var(--foreground) / 0.8)' }}
            data-testid="featured-excerpt"
          >
            {featuredEntry.excerpt}
          </p>
          <div
            className="flex items-center gap-4 text-sm font-sans"
            style={{ color: 'hsl(var(--muted-foreground))' }}
            data-testid="featured-author"
          >
            <span className="w-8 h-[1px]" style={{ backgroundColor: 'hsl(var(--border))' }} />
            {featuredEntry.author}
          </div>
        </div>
      </section>

      {/* Grid of recent entries */}
      <section data-testid="recent-entries">
        <div
          className="flex items-baseline justify-between mb-12 pb-4"
          style={{ borderBottom: '1px solid hsl(var(--border) / 0.4)' }}
        >
          <h3
            className="font-sans text-sm tracking-widest uppercase"
            style={{ color: 'hsl(var(--foreground) / 0.6)' }}
          >
            Selected Records
          </h3>
          <Link
            href="/archive"
            className="font-sans text-xs tracking-widest uppercase transition-colors"
            style={{ color: 'hsl(var(--accent))' }}
            data-testid="link-view-archive"
          >
            View Complete Archive
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-12 md:gap-8">
          {recentEntries.map((entry, index) => (
            <article key={entry.id} className="group" data-testid={`recent-entry-${entry.id}`}>

              {/* Archival image — only on the first card */}
              {index === 0 && (
                <div className="relative mb-6">
                  {/* Original placeholder — hidden while the clone is falling/returning */}
                  <div
                    ref={imageRef}
                    style={{
                      height: '112px',
                      opacity: originalVisible ? 1 : 0,
                      transition: 'none',
                    }}
                    data-testid="archival-image-slot"
                  >
                    <ArchivalImageContent />
                  </div>

                  {/* Archival note — fades in after restoration */}
                  {showNote && (
                    <p
                      className="mt-3 font-sans uppercase"
                      style={{
                        fontSize: '10px',
                        letterSpacing: '0.18em',
                        color: 'hsl(var(--muted-foreground) / 0.55)',
                        animation: 'tlw-note-in 1.2s ease-out forwards',
                      }}
                      data-testid="archival-note"
                    >
                      Last modified: 17 years ago.
                    </p>
                  )}
                </div>
              )}

              <p
                className="font-sans text-xs tracking-wider mb-4 pl-3"
                style={{
                  color: 'hsl(var(--muted-foreground))',
                  borderLeft: '1px solid hsl(var(--accent) / 0.3)',
                }}
              >
                {entry.date}
              </p>
              <Link href="/archive" className="block">
                <h4
                  className="text-2xl font-serif mb-4 transition-colors duration-500 line-clamp-2"
                  style={{ color: 'hsl(var(--foreground))' }}
                >
                  {entry.title}
                </h4>
              </Link>
              <p
                className="text-base font-serif leading-relaxed mb-6 line-clamp-3"
                style={{ color: 'hsl(var(--foreground) / 0.7)' }}
              >
                {entry.excerpt}
              </p>
              <p
                className="text-xs font-sans uppercase tracking-widest"
                style={{ color: 'hsl(var(--muted-foreground))' }}
              >
                By {entry.author}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* Falling image clone — fixed position, exists only while airborne */}
      {fallingRect && (imagePhase === 'falling' || imagePhase === 'returning') && (
        <div
          onClick={imagePhase === 'falling' ? handleFallingClick : undefined}
          style={{
            position: 'fixed',
            left: fallingRect.left,
            top: fallingRect.top + fallingY,
            width: fallingRect.width,
            height: fallingRect.height,
            zIndex: 9999,
            cursor: imagePhase === 'falling' ? 'pointer' : 'default',
            pointerEvents: imagePhase === 'falling' ? 'auto' : 'none',
            transform: `rotate(${imagePhase === 'returning' ? 0 : fallingRotation}deg) translateX(${imagePhase === 'returning' ? 0 : fallingDrift}px)`,
            transition: imagePhase === 'returning' ? 'transform 0.3s ease-out' : 'none',
            // Faint shadow grows as it falls — depth cue
            boxShadow: imagePhase === 'falling'
              ? `0 ${Math.min(fallingY * 0.08, 12)}px ${Math.min(fallingY * 0.2, 30)}px rgba(0,0,0,${Math.min(fallingY * 0.001, 0.12)})`
              : 'none',
          }}
          data-testid="falling-image"
        >
          <ArchivalImageContent />
        </div>
      )}
    </div>
  );
}
