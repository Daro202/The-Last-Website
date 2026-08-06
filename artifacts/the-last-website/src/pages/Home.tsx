import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import { MOCK_ENTRIES } from '@/data/mock-data';
import { Link } from 'wouter';
import { useWorldStore, getWorldState } from '@/store/world';
import type { ObjectState } from '@/store/world';
import { staggerContainer, staggerChild, VIEWPORT_ONCE } from '@/lib/animations';
import TitleShatter from '@/components/TitleShatter';

// ─── Types ─────────────────────────────────────────────────────────────────────

type ImagePhase = 'normal' | 'falling' | 'returning' | 'restored' | 'gone';

/**
 * Local animation phase for the "C" letter — transient, never persisted.
 * World state (heroC.state) is the ground truth; cPhase drives the RAF loops
 * and CSS transitions that happen within a single mount.
 */
type CPhase = 'idle' | 'falling' | 'landed' | 'dragging' | 'snapping';

interface FallingRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

// ─── Heading "C" rotation by world state ──────────────────────────────────────

function cRotation(state: ObjectState): string {
  switch (state) {
    case 'stable':    return 'rotate(0deg)';
    case 'tilted':    return 'rotate(75deg)';
    case 'restored':  return 'rotate(8deg)';   // slightly damaged, not perfectly repaired
    case 'weakening': return 'rotate(12deg)';  // visibly worsening
    default:          return 'rotate(0deg)';
  }
}

// The snap animation ends at the restored tilt, not 0°, so the heading "C"
// appears without a jump when the clone is removed.
const SNAP_TARGET_ROTATION = 'rotate(8deg)';

// ─── Archival image (unchanged) ───────────────────────────────────────────────

function ArchivalImageContent() {
  return (
    <div
      className="w-full h-full flex flex-col items-center justify-center relative overflow-hidden"
      style={{
        border: '1px solid rgba(0,0,0,0.12)',
        backgroundColor: 'hsl(var(--muted) / 0.25)',
      }}
    >
      <div
        className="absolute inset-0 opacity-[0.035]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='300'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='300' height='300' filter='url(%23noise)' opacity='1'/%3E%3C/svg%3E")`,
          backgroundRepeat: 'repeat',
          backgroundSize: '200px 200px',
        }}
      />
      <div
        className="absolute w-full"
        style={{ top: '38%', height: '1px', backgroundColor: 'rgba(0,0,0,0.06)' }}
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

// ─── Home ─────────────────────────────────────────────────────────────────────

export default function Home() {
  const featuredEntry = MOCK_ENTRIES[0];
  const recentEntries = MOCK_ENTRIES.slice(1, 4);

  // Subscribe to the world store — re-renders when heroC state changes
  const { objects, updateObject, completeEvent } = useWorldStore();
  const heroC = objects['hero-c'];

  // ── "C" local animation state ───────────────────────────────────────────────
  // Initialised from world state so re-mounts restore the correct position

  const [cPhase, setCPhase] = useState<CPhase>(() => {
    const { objects: objs } = getWorldState();
    return objs['hero-c'].state === 'fallen' ? 'landed' : 'idle';
  });

  const [cPos, setCPos] = useState(() => {
    const { objects: objs } = getWorldState();
    return objs['hero-c'].position ?? { x: 0, y: 0 };
  });

  const [cFontSize, setCFontSize] = useState(() => {
    const { objects: objs } = getWorldState();
    return objs['hero-c'].fontMeta?.size ?? '72px';
  });

  // Refs for "C" physics — kept out of state to avoid re-renders mid-animation
  const cLetterRef = useRef<HTMLSpanElement>(null);
  const excerptRef  = useRef<HTMLParagraphElement>(null);
  const cOriginPos  = useRef({ x: 0, y: 0 });
  const cPhaseRef   = useRef<CPhase>('idle');
  cPhaseRef.current = cPhase;
  const cPosRef     = useRef(cPos);
  const cRafRef     = useRef<number | undefined>(undefined);
  const dragOffset  = useRef({ x: 0, y: 0 });

  const setTrackedCPos = useCallback((pos: { x: number; y: number }) => {
    cPosRef.current = pos;
    setCPos(pos);
  }, []);

  // ── Opening devastation: global shudder + letter buckle ─────────────────────
  const heroHeadingRef = useRef<HTMLHeadingElement>(null);
  const [buckle, setBuckle] = useState(false);
  // The big opening hit: the whole title disintegrates into embers.
  const [shatter, setShatter] = useState(false);
  // While the shatter runs, the real heading is hidden so the particles read as
  // the actual title blowing apart (not a duplicate). It reappears — damaged,
  // C already fallen — when the shatter fades.
  const [heroHidden, setHeroHidden] = useState(false);

  // Short, violent screen-shake via the Web Animations API (no library, no CSS
  // keyframes needed). Runs on the heading only — the falling "C" is portaled to
  // <body>, so this transform never touches its coordinate space.
  const triggerShudder = useCallback(() => {
    const el = heroHeadingRef.current;
    if (!el) return;
    el.animate(
      [
        { transform: 'translate(0,0)' },
        { transform: 'translate(-6px, 3px) skewX(-1.2deg)' },
        { transform: 'translate(5px, -4px) skewX(1deg)' },
        { transform: 'translate(-3px, 2px)' },
        { transform: 'translate(4px, -1px)' },
        { transform: 'translate(0,0)' },
      ],
      { duration: 320, easing: 'cubic-bezier(.36,.07,.19,.97)' },
    );
  }, []);

  // ── Image fall state (unchanged) ────────────────────────────────────────────

  const [imagePhase, setImagePhase] = useState<ImagePhase>('normal');
  const [showNote,   setShowNote]   = useState(false);
  const [fallingRect, setFallingRect] = useState<FallingRect | null>(null);
  const [fallingY,    setFallingY]    = useState(0);
  const imageRef    = useRef<HTMLDivElement>(null);
  const phaseRef    = useRef<ImagePhase>('normal');
  const velocityRef = useRef(0);
  const currentYRef = useRef(0);
  const rafRef      = useRef<number | undefined>(undefined);
  phaseRef.current  = imagePhase;

  // ── Image gravity (unchanged) ────────────────────────────────────────────────

  const startGravity = useCallback(() => {
    velocityRef.current = 0;
    currentYRef.current = 0;

    const loop = () => {
      if (phaseRef.current !== 'falling') return;
      velocityRef.current += 0.22;
      currentYRef.current += velocityRef.current;
      setFallingY(currentYRef.current);
      const rect = imageRef.current?.getBoundingClientRect();
      if (rect && rect.top + currentYRef.current > window.innerHeight + 80) {
        setImagePhase('gone');
        return;
      }
      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);
  }, []);

  // ── "C" gravity loop ─────────────────────────────────────────────────────────
  // Falls until it reaches the excerpt paragraph, bounces to rest, then persists.

  const startCFall = useCallback(() => {
    if (!cLetterRef.current || !excerptRef.current) return;

    const originRect  = cLetterRef.current.getBoundingClientRect();
    const excerptRect = excerptRef.current.getBoundingClientRect();
    const cs          = window.getComputedStyle(cLetterRef.current);
    const capturedSize = cs.fontSize;

    setCFontSize(capturedSize);

    // Persist font metadata immediately so re-mounts render at the right size
    getWorldState().updateObject('hero-c', { fontMeta: { size: capturedSize } });

    // Store in DOCUMENT space (add scroll offset) so the resting "C" scrolls
    // with the page instead of sticking to the viewport.
    const startX  = originRect.left + window.scrollX;
    const startY  = originRect.top  + window.scrollY;
    // Bottom of the "C" touches the top of the paragraph, +8 px overlap for weight
    const targetY = excerptRect.top + window.scrollY - originRect.height + 8;

    cOriginPos.current = { x: startX, y: startY };
    setTrackedCPos({ x: startX, y: startY });
    cPhaseRef.current = 'falling';
    setCPhase('falling');

    let vel      = 0;
    let currentY = startY;
    let currentX = startX;

    const loop = () => {
      if (cPhaseRef.current !== 'falling') return;

      vel      += 0.38;
      currentY += vel;
      currentX += vel * 0.025; // slight rightward bias from the 75° tilt

      if (currentY >= targetY) {
        // Damped bounce — one or two rebounds then settles
        currentY = targetY;
        vel = -vel * 0.20;

        if (Math.abs(vel) < 0.6) {
          setTrackedCPos({ x: currentX, y: targetY });
          cPhaseRef.current = 'landed';
          setCPhase('landed');
          // Persist the resting position in world state
          getWorldState().updateObject('hero-c', {
            state:    'fallen',
            integrity: 70,
            position:  { x: currentX, y: targetY },
          });
          return;
        }
      }

      setTrackedCPos({ x: currentX, y: currentY });
      cRafRef.current = requestAnimationFrame(loop);
    };

    cRafRef.current = requestAnimationFrame(loop);
  }, [setTrackedCPos]);

  // ── Mount logic ──────────────────────────────────────────────────────────────
  // Reads world state once at mount to decide what sequence to run.
  // Uses getWorldState() (non-reactive) so the effect deps stay stable.

  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];

    const { objects: objs, completedEvents } = getWorldState();
    const hc = objs['hero-c'];

    if (hc.state === 'stable' && !completedEvents.includes('hero-c-tilt')) {
      // Fresh session — fast, dense collapse in the first ~3.5s.
      // 1) global shudder almost immediately ("something is wrong")
      timers.push(setTimeout(() => triggerShudder(), 700));
      // 2) heading letters buckle in a stagger (cascade, not a single fall)
      timers.push(setTimeout(() => setBuckle(true), 1300));
      // 3) THE BIG HIT — the whole title disintegrates into embers
      timers.push(setTimeout(() => { setHeroHidden(true); setShatter(true); }, 1350));
      // 3) the "C" tilts, then detaches
      timers.push(setTimeout(() => {
        const { updateObject: uo, completeEvent: ce } = getWorldState();
        uo('hero-c', { state: 'tilted', integrity: 85 });
        ce('hero-c-tilt');
      }, 1500));
      timers.push(setTimeout(() => startCFall(), 1900));
      // 4) second shudder as the structure gives way
      timers.push(setTimeout(() => triggerShudder(), 2600));

    } else if (hc.state === 'tilted') {
      // Returned to Home between tilt and fall — skip the 6s wait
      timers.push(setTimeout(() => startCFall(), 400));

    } else if (hc.state === 'fallen') {
      // Already landed — cPhase initialised as 'landed', cPos from persisted position
      // Store the origin so snap detection has something to compare against.
      // We can approximate it from the letter ref once it renders.
      requestAnimationFrame(() => {
        if (cLetterRef.current) {
          const r = cLetterRef.current.getBoundingClientRect();
          cOriginPos.current = { x: r.left, y: r.top };
        }
      });

    } else if (hc.state === 'restored' && hc.nextDecayAt && Date.now() >= hc.nextDecayAt) {
      // Restoration has expired — advance to weakening
      getWorldState().updateObject('hero-c', { state: 'weakening' });
    }

    // Image fall — pulled forward to ~3.2s so it lands inside the opening cascade
    timers.push(setTimeout(() => {
      if (!imageRef.current) return;
      const rect = imageRef.current.getBoundingClientRect();
      setFallingRect({ left: rect.left, top: rect.top, width: rect.width, height: rect.height });
      setFallingY(0);
      setImagePhase('falling');
      requestAnimationFrame(() => startGravity());
    }, 3200));

    return () => {
      timers.forEach(clearTimeout);
      if (rafRef.current   !== undefined) cancelAnimationFrame(rafRef.current);
      if (cRafRef.current  !== undefined) cancelAnimationFrame(cRafRef.current);
    };
  }, [startCFall, startGravity]);

  // ── Image click-to-return (unchanged) ────────────────────────────────────────

  const handleFallingClick = useCallback(() => {
    if (phaseRef.current !== 'falling') return;
    if (rafRef.current !== undefined) cancelAnimationFrame(rafRef.current);
    setImagePhase('returning');

    const capturedY = currentYRef.current;
    const duration  = 1100;
    const startTime = performance.now();

    const returnLoop = (now: number) => {
      const elapsed = now - startTime;
      const t       = Math.min(elapsed / duration, 1);
      const eased   = 1 - Math.pow(1 - t, 3);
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

  // ── "C" drag handlers ─────────────────────────────────────────────────────────

  const handleCPointerDown = useCallback((e: React.PointerEvent<HTMLSpanElement>) => {
    if (cPhaseRef.current !== 'landed') return;
    e.preventDefault();
    dragOffset.current = {
      x: e.clientX + window.scrollX - cPosRef.current.x,
      y: e.clientY + window.scrollY - cPosRef.current.y,
    };
    cPhaseRef.current = 'dragging';
    setCPhase('dragging');
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  }, []);

  const handleCPointerMove = useCallback((e: React.PointerEvent<HTMLSpanElement>) => {
    if (cPhaseRef.current !== 'dragging') return;
    setTrackedCPos({
      x: e.clientX + window.scrollX - dragOffset.current.x,
      y: e.clientY + window.scrollY - dragOffset.current.y,
    });
  }, [setTrackedCPos]);

  const handleCPointerUp = useCallback((_e: React.PointerEvent<HTMLSpanElement>) => {
    if (cPhaseRef.current !== 'dragging') return;

    const dist = Math.hypot(
      cPosRef.current.x - cOriginPos.current.x,
      cPosRef.current.y - cOriginPos.current.y,
    );

    if (dist < 80) {
      // Within snap zone — animate home
      setTrackedCPos(cOriginPos.current);
      cPhaseRef.current = 'snapping';
      setCPhase('snapping');
    } else {
      // Dropped elsewhere — update persisted position and stay landed
      getWorldState().updateObject('hero-c', { position: cPosRef.current });
      cPhaseRef.current = 'landed';
      setCPhase('landed');
    }
  }, [setTrackedCPos]);

  // Fires once per transitioning CSS property — guard on 'transform'
  const handleSnapComplete = useCallback((e: React.TransitionEvent<HTMLSpanElement>) => {
    if (e.propertyName !== 'transform') return;
    if (cPhaseRef.current !== 'snapping') return;

    cPhaseRef.current = 'idle';
    setCPhase('idle');

    const { restorationDuration } = getWorldState().objects['hero-c'];
    updateObject('hero-c', {
      state:      'restored',
      integrity:   72,
      position:    null,
      nextDecayAt: Date.now() + restorationDuration,
    });
  }, [updateObject]);

  // ── Derived render flags ──────────────────────────────────────────────────────

  const imageOriginalVisible = imagePhase === 'normal' || imagePhase === 'restored';
  const fallingRotation      = Math.min(fallingY * 0.012, 2.2);
  const fallingDrift         = Math.min(fallingY * 0.035, 22);

  // The heading "C" is invisible while the clone is airborne
  const cIsFlying =
    cPhase === 'falling' ||
    cPhase === 'landed'  ||
    cPhase === 'dragging'||
    cPhase === 'snapping';

  // ── Render ────────────────────────────────────────────────────────────────────

  return (
    <div data-testid="page-home">

      {/* ── Featured Entry ─────────────────────────────────────────────────── */}
      <section
        className="mb-28 md:mb-44"
        data-testid="featured-entry"
        style={{ position: 'relative' }}
      >
        {/* Atmospheric watermark — ghost echo of the title behind the hero */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            top: '-2rem',
            left: '-1.5rem',
            right: 0,
            overflow: 'hidden',
            pointerEvents: 'none',
            userSelect: 'none',
            zIndex: 0,
          }}
        >
          <span
            style={{
              display: 'block',
              fontFamily: '"Cormorant Garamond", Georgia, serif',
              fontSize: 'clamp(8rem, 23vw, 30rem)',
              fontWeight: 400,
              lineHeight: 0.82,
              color: 'hsl(var(--foreground))',
              opacity: 0.026,
              letterSpacing: '-0.04em',
              whiteSpace: 'nowrap',
              fontFeatureSettings: '"liga" 1, "kern" 1',
            }}
          >
            Cartography
          </span>
        </div>

        {/* Content — sits above watermark */}
        <div style={{ position: 'relative', zIndex: 1 }}>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.9, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
            className="font-sans uppercase mb-7"
            style={{
              fontSize: '0.65rem',
              letterSpacing: '0.22em',
              color: 'hsl(var(--muted-foreground))',
            }}
            data-testid="featured-date"
          >
            {featuredEntry.date} &mdash; Featured
          </motion.p>

          <Link href="/archive" className="group block">
            <motion.h2
              ref={heroHeadingRef}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 1, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
              style={{
                fontFamily: '"Cormorant Garamond", Georgia, serif',
                fontSize: 'clamp(2.6rem, 5.5vw, 7rem)',
                fontWeight: 400,
                lineHeight: 1.04,
                letterSpacing: '-0.025em',
                color: 'hsl(var(--foreground))',
                marginBottom: '2rem',
                fontFeatureSettings: '"liga" 1, "kern" 1',
                fontOpticalSizing: 'auto',
                // The heading buckles as the structure fails — a slump + skew that
                // reads as collapse, not a neat tilt.
                transform: buckle
                  ? 'rotate(-1.6deg) skewY(1.5deg) translateY(7px)'
                  : 'none',
                transformOrigin: 'left center',
                filter: buckle ? 'blur(0.35px)' : 'none',
                visibility: heroHidden ? 'hidden' : 'visible',
                transition:
                  'transform 560ms cubic-bezier(0.34, 1.4, 0.64, 1), filter 560ms ease',
                willChange: 'transform',
              }}
              data-testid="featured-title"
            >
              {/*
                The "C" span is the anchor for the entire detachment system.
                - While flying: visibility:hidden preserves layout ("artography" doesn't shift)
                - The ref is used to measure origin position for both the fall start and snap detection
                - Rotation is driven by world state (stable/tilted/restored/weakening)
              */}
              The{' '}
              <span
                ref={cLetterRef}
                style={{
                  display: 'inline-block',
                  transformOrigin: 'center bottom',
                  transform: cIsFlying ? cRotation('tilted') : cRotation(heroC.state),
                  transition: 'transform 300ms ease-out',
                  visibility: cIsFlying ? 'hidden' : 'visible',
                }}
              >
                C
              </span>
              artography of Silence
            </motion.h2>
          </Link>

          <motion.p
            ref={excerptRef}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.9, delay: 0.28, ease: [0.22, 1, 0.36, 1] }}
            style={{
              fontFamily: '"Cormorant Garamond", Georgia, serif',
              fontSize: 'clamp(1.05rem, 1.6vw, 1.3rem)',
              lineHeight: 1.72,
              color: 'hsl(var(--foreground) / 0.76)',
              marginBottom: '2rem',
              maxWidth: '38rem',
            }}
            data-testid="featured-excerpt"
          >
            {featuredEntry.excerpt}
          </motion.p>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.38, ease: [0.22, 1, 0.36, 1] }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '1rem',
              fontFamily: 'var(--app-font-sans)',
              fontSize: '0.75rem',
              color: 'hsl(var(--muted-foreground))',
            }}
            data-testid="featured-author"
          >
            <span
              style={{
                width: '2rem',
                height: '1px',
                backgroundColor: 'hsl(var(--border))',
                display: 'inline-block',
              }}
            />
            {featuredEntry.author}
          </motion.div>
        </div>
      </section>

      {/* ── Selected Records ───────────────────────────────────────────────── */}
      <section data-testid="recent-entries">

        {/* Section header */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={VIEWPORT_ONCE}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          style={{
            display: 'flex',
            alignItems: 'baseline',
            justifyContent: 'space-between',
            borderBottom: '1px solid hsl(var(--border) / 0.35)',
            paddingBottom: '1rem',
            marginBottom: '3rem',
          }}
        >
          <span
            style={{
              fontFamily: 'var(--app-font-sans)',
              fontSize: '0.625rem',
              letterSpacing: '0.22em',
              textTransform: 'uppercase',
              color: 'hsl(var(--foreground) / 0.5)',
            }}
          >
            Selected Records
          </span>
          <Link
            href="/archive"
            style={{
              fontFamily: 'var(--app-font-sans)',
              fontSize: '0.625rem',
              letterSpacing: '0.2em',
              textTransform: 'uppercase',
              color: 'hsl(var(--accent))',
              textDecoration: 'none',
            }}
            data-testid="link-view-archive"
          >
            View Complete Archive
          </Link>
        </motion.div>

        {/* Asymmetric editorial grid:
            Left — large primary entry with archival image (the mechanics live here)
            Right — two smaller entries stacked, separated by a vertical rule */}
        <div
          className="grid grid-cols-1 md:grid-cols-[5fr_4fr] items-start"
          style={{ gap: 'clamp(2.5rem, 5vw, 4rem)' }}
        >

          {/* ── Large left entry ─────────────────────────────────────────── */}
          <motion.article
            key={recentEntries[0].id}
            data-testid={`recent-entry-${recentEntries[0].id}`}
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={VIEWPORT_ONCE}
            transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
            className="group"
          >
            {/* Archival image — mechanics preserved exactly */}
            <div className="relative mb-7">
              <div
                ref={imageRef}
                style={{
                  height: '148px',
                  opacity: imageOriginalVisible ? 1 : 0,
                  transition: 'none',
                }}
                data-testid="archival-image-slot"
              >
                <ArchivalImageContent />
              </div>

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

            <p
              className="font-sans uppercase mb-4 pl-3"
              style={{
                fontSize: '0.65rem',
                letterSpacing: '0.14em',
                color: 'hsl(var(--muted-foreground))',
                borderLeft: '1px solid hsl(var(--accent) / 0.35)',
              }}
            >
              {recentEntries[0].date}
            </p>
            <Link href="/archive" className="block">
              <h4
                style={{
                  fontFamily: '"Cormorant Garamond", Georgia, serif',
                  fontSize: 'clamp(1.4rem, 2.2vw, 1.85rem)',
                  fontWeight: 400,
                  lineHeight: 1.2,
                  letterSpacing: '-0.01em',
                  color: 'hsl(var(--foreground))',
                  marginBottom: '1rem',
                  transition: 'color 450ms ease',
                  fontFeatureSettings: '"liga" 1, "kern" 1',
                  textWrap: 'balance',
                }}
                onMouseEnter={e => (e.currentTarget.style.color = 'hsl(var(--accent))')}
                onMouseLeave={e => (e.currentTarget.style.color = 'hsl(var(--foreground))')}
              >
                {recentEntries[0].title}
              </h4>
            </Link>
            <p
              style={{
                fontFamily: '"Cormorant Garamond", Georgia, serif',
                fontSize: '1.05rem',
                lineHeight: 1.72,
                color: 'hsl(var(--foreground) / 0.68)',
                marginBottom: '1.25rem',
              }}
              className="line-clamp-4"
            >
              {recentEntries[0].excerpt}
            </p>
            <p
              style={{
                fontFamily: 'var(--app-font-sans)',
                fontSize: '0.65rem',
                letterSpacing: '0.16em',
                textTransform: 'uppercase',
                color: 'hsl(var(--muted-foreground))',
              }}
            >
              By {recentEntries[0].author}
            </p>
          </motion.article>

          {/* ── Right column — two stacked smaller entries ────────────────── */}
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={VIEWPORT_ONCE}
            variants={staggerContainer}
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '2.75rem',
              paddingLeft: 'clamp(0px, 3vw, 2.5rem)',
              borderLeft: '1px solid hsl(var(--border) / 0.25)',
            }}
            className="md:pl-10"
          >
            {recentEntries.slice(1).map((entry) => (
              <motion.article
                key={entry.id}
                data-testid={`recent-entry-${entry.id}`}
                variants={staggerChild}
                className="group"
              >
                <p
                  className="font-sans uppercase mb-3 pl-3"
                  style={{
                    fontSize: '0.6rem',
                    letterSpacing: '0.14em',
                    color: 'hsl(var(--muted-foreground))',
                    borderLeft: '1px solid hsl(var(--accent) / 0.3)',
                  }}
                >
                  {entry.date}
                </p>
                <Link href="/archive" className="block">
                  <h4
                    style={{
                      fontFamily: '"Cormorant Garamond", Georgia, serif',
                      fontSize: 'clamp(1.2rem, 1.8vw, 1.5rem)',
                      fontWeight: 400,
                      lineHeight: 1.25,
                      letterSpacing: '-0.01em',
                      color: 'hsl(var(--foreground))',
                      marginBottom: '0.75rem',
                      transition: 'color 450ms ease',
                      fontFeatureSettings: '"liga" 1, "kern" 1',
                      textWrap: 'balance',
                    }}
                    onMouseEnter={e => (e.currentTarget.style.color = 'hsl(var(--accent))')}
                    onMouseLeave={e => (e.currentTarget.style.color = 'hsl(var(--foreground))')}
                  >
                    {entry.title}
                  </h4>
                </Link>
                <p
                  style={{
                    fontFamily: '"Cormorant Garamond", Georgia, serif',
                    fontSize: '0.95rem',
                    lineHeight: 1.72,
                    color: 'hsl(var(--foreground) / 0.65)',
                    marginBottom: '1rem',
                  }}
                  className="line-clamp-3"
                >
                  {entry.excerpt}
                </p>
                <p
                  style={{
                    fontFamily: 'var(--app-font-sans)',
                    fontSize: '0.6rem',
                    letterSpacing: '0.16em',
                    textTransform: 'uppercase',
                    color: 'hsl(var(--muted-foreground))',
                  }}
                >
                  By {entry.author}
                </p>
              </motion.article>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ── Opening devastation: whole title disintegrates into embers ─────── */}
      <TitleShatter trigger={shatter} onDone={() => setHeroHidden(false)} />

      {/* ── Detached "C" clone — portaled to <body>, absolute in DOCUMENT space
             so it scrolls with the page instead of sticking to the viewport ── */}
      {cIsFlying && createPortal(
        <span
          onPointerDown={handleCPointerDown}
          onPointerMove={handleCPointerMove}
          onPointerUp={handleCPointerUp}
          onPointerCancel={handleCPointerUp}
          onTransitionEnd={handleSnapComplete}
          style={{
            position:      'absolute',
            left:           cPos.x,
            top:            cPos.y,
            fontFamily:    '"Cormorant Garamond", Georgia, serif',
            fontSize:       cFontSize,
            lineHeight:     1.1,
            color:         'hsl(var(--foreground))',
            display:       'inline-block',
            transformOrigin: 'center bottom',
            // Stays at 75° while airborne/landed/dragging; eases to restored tilt on snap
            transform:
              cPhase === 'snapping' ? SNAP_TARGET_ROTATION : 'rotate(75deg)',
            transition:
              cPhase === 'snapping'
                ? [
                    'left 580ms cubic-bezier(0.34, 1.56, 0.64, 1)',
                    'top 580ms cubic-bezier(0.34, 1.56, 0.64, 1)',
                    'transform 580ms cubic-bezier(0.34, 1.56, 0.64, 1)',
                  ].join(', ')
                : 'none',
            cursor:
              cPhase === 'landed'   ? 'grab'    :
              cPhase === 'dragging' ? 'grabbing' : 'default',
            zIndex:       9998,
            userSelect:   'none',
            WebkitUserSelect: 'none',
            pointerEvents:
              cPhase === 'landed' || cPhase === 'dragging' ? 'auto' : 'none',
            // Drop shadow gives physical presence when resting
            textShadow:
              cPhase === 'landed' || cPhase === 'dragging'
                ? '0 4px 14px rgba(0,0,0,0.16), 0 1px 4px rgba(0,0,0,0.10)'
                : 'none',
          }}
        >
          C
        </span>,
        document.body,
      )}

      {/* ── Falling archival image clone (unchanged) ───────────────────────── */}
      {fallingRect && (imagePhase === 'falling' || imagePhase === 'returning') && (
        <div
          onClick={imagePhase === 'falling' ? handleFallingClick : undefined}
          style={{
            position: 'fixed',
            left:     fallingRect.left,
            top:      fallingRect.top + fallingY,
            width:    fallingRect.width,
            height:   fallingRect.height,
            zIndex:   9999,
            cursor:   imagePhase === 'falling' ? 'pointer' : 'default',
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
