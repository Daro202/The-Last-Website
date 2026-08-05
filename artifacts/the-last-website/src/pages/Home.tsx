import React, { useState, useEffect, useRef, useCallback } from 'react';
import { MOCK_ENTRIES } from '@/data/mock-data';
import { Link } from 'wouter';

type ImagePhase = 'normal' | 'falling' | 'returning' | 'restored' | 'gone';
type CPhase = 'idle' | 'tilted' | 'falling' | 'landed' | 'dragging' | 'snapping' | 'restored';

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

  // --- Letter tilt + detachment state ---
  const [letterTilted, setLetterTilted] = useState(
    () => sessionStorage.getItem('tlw-c-tilted') === '1'
  );
  const [cPhase, setCPhase] = useState<CPhase>('idle');
  const [cPos, setCPos] = useState({ x: 0, y: 0 });
  const [cFontSize, setCFontSize] = useState('60px');

  // Refs for "C" letter physics
  const cLetterRef = useRef<HTMLSpanElement>(null);
  const excerptRef = useRef<HTMLParagraphElement>(null);
  const cOriginPos = useRef({ x: 0, y: 0 });  // fixed-coord origin at detach time
  const cPhaseRef = useRef<CPhase>('idle');
  cPhaseRef.current = cPhase;
  const cPosRef = useRef({ x: 0, y: 0 });
  const cRafRef = useRef<number | undefined>(undefined);
  const dragOffsetRef = useRef({ x: 0, y: 0 });

  // Sync cPosRef alongside state so pointer handlers always see current position
  const setTrackedCPos = useCallback((pos: { x: number; y: number }) => {
    cPosRef.current = pos;
    setCPos(pos);
  }, []);

  // --- Image fall state (unchanged) ---
  const [imagePhase, setImagePhase] = useState<ImagePhase>('normal');
  const [showNote, setShowNote] = useState(false);
  const [fallingRect, setFallingRect] = useState<FallingRect | null>(null);
  const [fallingY, setFallingY] = useState(0);
  const imageRef = useRef<HTMLDivElement>(null);
  const phaseRef = useRef<ImagePhase>('normal');
  const velocityRef = useRef(0);
  const currentYRef = useRef(0);
  const rafRef = useRef<number | undefined>(undefined);
  phaseRef.current = imagePhase;

  // Image gravity loop (unchanged)
  const startGravity = useCallback(() => {
    velocityRef.current = 0;
    currentYRef.current = 0;

    const loop = () => {
      if (phaseRef.current !== 'falling') return;
      velocityRef.current += 0.22;
      currentYRef.current += velocityRef.current;
      setFallingY(currentYRef.current);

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

  // "C" gravity loop — falls until it lands on the excerpt paragraph, then bounces to rest
  const startCFall = useCallback(() => {
    if (!cLetterRef.current || !excerptRef.current) return;

    const originRect = cLetterRef.current.getBoundingClientRect();
    const excerptRect = excerptRef.current.getBoundingClientRect();
    const computedStyle = window.getComputedStyle(cLetterRef.current);

    setCFontSize(computedStyle.fontSize);

    const startX = originRect.left;
    const startY = originRect.top;
    // Letter's bottom should just touch the top of the paragraph, +8px overlap for weight
    const targetY = excerptRect.top - originRect.height + 8;

    cOriginPos.current = { x: startX, y: startY };
    setTrackedCPos({ x: startX, y: startY });
    cPhaseRef.current = 'falling';
    setCPhase('falling');

    let vel = 0;
    let currentY = startY;
    let currentX = startX;

    const loop = () => {
      if (cPhaseRef.current !== 'falling') return;

      vel += 0.38;
      currentY += vel;
      // Very slight rightward drift — the 75° tilt gives it lateral bias
      currentX += vel * 0.025;

      if (currentY >= targetY) {
        // Bounce with damping — physical weight, not rubber
        currentY = targetY;
        vel = -vel * 0.20;

        if (Math.abs(vel) < 0.6) {
          // Settled
          setTrackedCPos({ x: currentX, y: targetY });
          cPhaseRef.current = 'landed';
          setCPhase('landed');
          return;
        }
      }

      setTrackedCPos({ x: currentX, y: currentY });
      cRafRef.current = requestAnimationFrame(loop);
    };

    cRafRef.current = requestAnimationFrame(loop);
  }, [setTrackedCPos]);

  useEffect(() => {
    const alreadyTilted = sessionStorage.getItem('tlw-c-tilted') === '1';

    // 6s: tilt (skip if already damaged from a previous visit this session)
    const glitchTimer = !alreadyTilted
      ? setTimeout(() => {
          sessionStorage.setItem('tlw-c-tilted', '1');
          setLetterTilted(true);
        }, 6000)
      : undefined;

    // "C" detaches 500ms after tilt completes, or 400ms after mount if already tilted
    const cFallDelay = alreadyTilted ? 400 : 6500;
    const cFallTimer = setTimeout(() => {
      startCFall();
    }, cFallDelay);

    // 9 seconds: the archival image detaches (unchanged)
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
      requestAnimationFrame(() => startGravity());
    }, 9000);

    return () => {
      clearTimeout(glitchTimer);
      clearTimeout(cFallTimer);
      clearTimeout(fallTimer);
      if (rafRef.current !== undefined) cancelAnimationFrame(rafRef.current);
      if (cRafRef.current !== undefined) cancelAnimationFrame(cRafRef.current);
    };
  }, [startGravity, startCFall]);

  // Image click-to-return (unchanged)
  const handleFallingClick = useCallback(() => {
    if (phaseRef.current !== 'falling') return;
    if (rafRef.current !== undefined) cancelAnimationFrame(rafRef.current);
    setImagePhase('returning');

    const capturedY = currentYRef.current;
    const duration = 1100;
    const startTime = performance.now();

    const returnLoop = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(elapsed / duration, 1);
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

  // --- "C" drag handlers ---

  const handleCPointerDown = useCallback((e: React.PointerEvent<HTMLSpanElement>) => {
    if (cPhaseRef.current !== 'landed') return;
    e.preventDefault();
    dragOffsetRef.current = {
      x: e.clientX - cPosRef.current.x,
      y: e.clientY - cPosRef.current.y,
    };
    cPhaseRef.current = 'dragging';
    setCPhase('dragging');
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  }, []);

  const handleCPointerMove = useCallback((e: React.PointerEvent<HTMLSpanElement>) => {
    if (cPhaseRef.current !== 'dragging') return;
    setTrackedCPos({
      x: e.clientX - dragOffsetRef.current.x,
      y: e.clientY - dragOffsetRef.current.y,
    });
  }, [setTrackedCPos]);

  const handleCPointerUp = useCallback((_e: React.PointerEvent<HTMLSpanElement>) => {
    if (cPhaseRef.current !== 'dragging') return;

    const dist = Math.hypot(
      cPosRef.current.x - cOriginPos.current.x,
      cPosRef.current.y - cOriginPos.current.y,
    );

    if (dist < 80) {
      // Close enough — snap home
      setTrackedCPos(cOriginPos.current);
      cPhaseRef.current = 'snapping';
      setCPhase('snapping');
    } else {
      cPhaseRef.current = 'landed';
      setCPhase('landed');
    }
  }, [setTrackedCPos]);

  // Called once per transitioning property; guard to act only on 'transform'
  const handleSnapComplete = useCallback((e: React.TransitionEvent<HTMLSpanElement>) => {
    if (e.propertyName !== 'transform') return;
    if (cPhaseRef.current !== 'snapping') return;
    // Restore the heading "C" — fully healed, no tilt
    cPhaseRef.current = 'restored';
    setCPhase('restored');
    setLetterTilted(false);
    sessionStorage.removeItem('tlw-c-tilted');
  }, []);

  // Derived render flags
  const originalImageVisible = imagePhase === 'normal' || imagePhase === 'restored';
  const fallingRotation = Math.min(fallingY * 0.012, 2.2);
  const fallingDrift = Math.min(fallingY * 0.035, 22);

  // "C" is flying (hidden from heading) while airborne, landed, or dragging
  const cIsFlying =
    cPhase === 'falling' ||
    cPhase === 'landed' ||
    cPhase === 'dragging' ||
    cPhase === 'snapping';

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
              {/* "C" span — invisible while airborne but still occupies layout space */}
              The{' '}
              <span
                ref={cLetterRef}
                style={{
                  display: 'inline-block',
                  transformOrigin: 'center bottom',
                  // Tilted while damaged; rotates back to 0 on restore
                  transform:
                    letterTilted && !cIsFlying && cPhase !== 'restored'
                      ? 'rotate(75deg)'
                      : 'rotate(0deg)',
                  transition:
                    cPhase === 'restored'
                      ? 'transform 500ms cubic-bezier(0.34, 1.56, 0.64, 1)'
                      : 'transform 300ms ease-out',
                  // Hidden while airborne — preserves layout so "artography" doesn't shift
                  visibility: cIsFlying ? 'hidden' : 'visible',
                }}
              >
                C
              </span>
              artography of Silence
            </h2>
          </Link>
          <p
            ref={excerptRef}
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
                      opacity: originalImageVisible ? 1 : 0,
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

      {/* ── Detached "C" — fixed clone, airborne / resting / draggable ────────── */}
      {cIsFlying && (
        <span
          onPointerDown={handleCPointerDown}
          onPointerMove={handleCPointerMove}
          onPointerUp={handleCPointerUp}
          onPointerCancel={handleCPointerUp}
          onTransitionEnd={handleSnapComplete}
          style={{
            position: 'fixed',
            left: cPos.x,
            top: cPos.y,
            fontFamily: '"Cormorant Garamond", Georgia, serif',
            fontSize: cFontSize,
            lineHeight: 1.1,
            fontWeight: 300,
            color: 'hsl(var(--foreground))',
            display: 'inline-block',
            transformOrigin: 'center bottom',
            // Stays at 75° while airborne/landed/dragging; straightens on snap
            transform: cPhase === 'snapping' ? 'rotate(0deg)' : 'rotate(75deg)',
            // CSS transition active only during snap — handles left, top, and rotation together
            transition:
              cPhase === 'snapping'
                ? [
                    'left 580ms cubic-bezier(0.34, 1.56, 0.64, 1)',
                    'top 580ms cubic-bezier(0.34, 1.56, 0.64, 1)',
                    'transform 580ms cubic-bezier(0.34, 1.56, 0.64, 1)',
                  ].join(', ')
                : 'none',
            cursor:
              cPhase === 'landed'
                ? 'grab'
                : cPhase === 'dragging'
                ? 'grabbing'
                : 'default',
            zIndex: 9998,
            userSelect: 'none',
            WebkitUserSelect: 'none',
            pointerEvents:
              cPhase === 'landed' || cPhase === 'dragging' ? 'auto' : 'none',
            // Subtle shadow when resting — gives it physical presence on the text
            textShadow:
              cPhase === 'landed' || cPhase === 'dragging'
                ? '0 3px 10px rgba(0,0,0,0.13), 0 1px 3px rgba(0,0,0,0.08)'
                : 'none',
          }}
        >
          C
        </span>
      )}

      {/* ── Falling archival image clone (unchanged) ───────────────────────── */}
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
            boxShadow:
              imagePhase === 'falling'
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
