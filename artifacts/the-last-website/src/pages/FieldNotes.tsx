import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import { staggerContainer, staggerChild, VIEWPORT_ONCE } from '@/lib/animations';

// ─── Types ─────────────────────────────────────────────────────────────────────

type DetachPhase =
  | 'attached'   // photo in normal flow
  | 'detaching'  // RAF-driven slow peel away from frame
  | 'settled'    // resting below frame, draggable
  | 'dragging'   // pointer captured
  | 'snapping'   // CSS transition back to origin
  | 'restored';  // returned, symbols hidden again

interface V2 { x: number; y: number; }

// ─── Constants ─────────────────────────────────────────────────────────────────

const PEEL_DELAY  = 10_000; // ms before the first adhesive failure
const PEEL_DUR    = 3_400;  // ms duration of the peel animation
const SETTLE_Y    = 160;    // px — how far below the frame the photo lands
const SETTLE_ROT  = 4;      // degrees of final tilt
const SNAP_ZONE   = 110;    // px — magnetic snap radius

// ─── Illustrations ─────────────────────────────────────────────────────────────

function OfficeAtDusk() {
  return (
    <svg viewBox="0 0 560 340" xmlns="http://www.w3.org/2000/svg"
      style={{ display: 'block', width: '100%', height: 'auto' }} aria-hidden="true">
      <defs>
        <linearGradient id="fn-sky-dusk" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%"   stopColor="#14102a"/>
          <stop offset="30%"  stopColor="#2c1838"/>
          <stop offset="65%"  stopColor="#7a2e1a"/>
          <stop offset="85%"  stopColor="#bf5820"/>
          <stop offset="100%" stopColor="#d88030"/>
        </linearGradient>
        <linearGradient id="fn-floor-vignette" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%"   stopColor="#1a1510" stopOpacity="0"/>
          <stop offset="100%" stopColor="#1a1510" stopOpacity="0.55"/>
        </linearGradient>
      </defs>

      {/* Paper ground */}
      <rect width="560" height="340" fill="#eae5da"/>

      {/* Ceiling rail */}
      <rect x="0" y="0" width="560" height="26" fill="#181410"/>

      {/* Left wall column */}
      <rect x="0" y="0" width="72" height="340" fill="#181410"/>

      {/* Right wall column */}
      <rect x="390" y="0" width="170" height="340" fill="#181410"/>

      {/* Floor */}
      <rect x="0" y="278" width="560" height="62" fill="#181410"/>

      {/* Window — dusk sky */}
      <rect x="72" y="26" width="318" height="252" fill="url(#fn-sky-dusk)"/>

      {/* Venetian blind slats — horizontal bars across window */}
      {Array.from({ length: 22 }, (_, i) => {
        const y = 26 + i * 11.5;
        const thick = i % 4 === 0;
        return (
          <rect key={i} x="72" y={y} width="318" height={thick ? 3 : 1.2}
            fill="#080810" opacity={thick ? 0.75 : 0.35}/>
        );
      })}

      {/* Interior window frame / trim */}
      <rect x="69"  y="24"  width="4"   height="258" fill="#28221a"/>
      <rect x="387" y="24"  width="4"   height="258" fill="#28221a"/>
      <rect x="69"  y="24"  width="322" height="4"   fill="#28221a"/>
      <rect x="69"  y="278" width="322" height="4"   fill="#28221a"/>

      {/* Desk surface */}
      <rect x="295" y="210" width="185" height="11" fill="#0c0a07" rx="1"/>
      {/* Desk legs */}
      <rect x="300" y="221" width="7"   height="57" fill="#0c0a07"/>
      <rect x="467" y="221" width="7"   height="57" fill="#0c0a07"/>
      {/* Desk side panel */}
      <rect x="297" y="221" width="177" height="3"  fill="#0c0a07" opacity="0.4"/>

      {/* Chair back */}
      <rect x="330" y="178" width="52" height="32" fill="#100e0b" rx="3"/>
      {/* Chair seat */}
      <rect x="336" y="210" width="38" height="9"  fill="#100e0b" rx="2"/>
      {/* Chair post */}
      <rect x="350" y="219" width="5"  height="22" fill="#100e0b"/>
      {/* Chair base */}
      <ellipse cx="352" cy="243" rx="16" ry="5"   fill="#100e0b"/>

      {/* Single hanging lamp — cord + shade + minimal glow */}
      <line x1="168" y1="26" x2="168" y2="92" stroke="#0c0a07" strokeWidth="1.2" opacity="0.7"/>
      <ellipse cx="168" cy="99" rx="22" ry="9"  fill="#0c0a07" opacity="0.8"/>
      <ellipse cx="168" cy="96" rx="14" ry="5"  fill="#d88030" opacity="0.1"/>

      {/* Warm light bars on floor from blinds — ghost of exterior light */}
      {Array.from({ length: 6 }, (_, i) => (
        <rect key={i} x="72" y={280 + i * 2.5} width="318" height="1.5"
          fill="#d88030" opacity={0.07 - i * 0.01}/>
      ))}

      {/* Floor vignette */}
      <rect x="0" y="235" width="560" height="105" fill="url(#fn-floor-vignette)"/>
    </svg>
  );
}

function CityStreet() {
  return (
    <svg viewBox="0 0 560 340" xmlns="http://www.w3.org/2000/svg"
      style={{ display: 'block', width: '100%', height: 'auto' }} aria-hidden="true">
      <defs>
        <radialGradient id="fn-lamp-glow" cx="50%" cy="10%" r="90%">
          <stop offset="0%"   stopColor="#d8c870" stopOpacity="0.25"/>
          <stop offset="100%" stopColor="#d8c870" stopOpacity="0"/>
        </radialGradient>
        <linearGradient id="fn-street-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%"   stopColor="#bdbab4"/>
          <stop offset="100%" stopColor="#a8a49e"/>
        </linearGradient>
      </defs>

      {/* Winter sky */}
      <rect width="560" height="340" fill="url(#fn-street-sky)"/>

      {/* Street */}
      <rect x="0" y="268" width="560" height="72" fill="#28261e"/>
      {/* Kerb */}
      <rect x="0" y="268" width="560" height="5"  fill="#3c3a30"/>
      {/* Road markings */}
      <rect x="180" y="295" width="30" height="5" fill="#3c3a30" opacity="0.5"/>
      <rect x="260" y="295" width="30" height="5" fill="#3c3a30" opacity="0.5"/>
      <rect x="340" y="295" width="30" height="5" fill="#3c3a30" opacity="0.5"/>

      {/* Building A — left, tallest */}
      <rect x="0"   y="38"  width="138" height="230" fill="#1c1a16"/>
      {([
        [10,60],[42,60],[80,60],[112,60],
        [10,90],[80,90],[112,90],
        [10,120],[42,120],
        [10,150],[42,150],[80,150],[112,150],
        [80,180],[10,180],
        [42,210],[112,210],
      ] as [number,number][]).map(([x,y],i) => (
        <rect key={i} x={x} y={y} width="18" height="22"
          fill={i%3===0 ? '#d8c870' : '#1c1a16'} opacity={i%3===0 ? 0.55 : 1}/>
      ))}

      {/* Building B — centre, medium height */}
      <rect x="188" y="102" width="168" height="166" fill="#22201a"/>
      {([
        [198,118],[222,118],[258,118],[310,118],
        [198,148],[258,148],
        [198,178],[222,178],[310,178],
        [258,208],[310,208],
      ] as [number,number][]).map(([x,y],i) => (
        <rect key={i} x={x} y={y} width="16" height="20"
          fill={i%2===0 ? '#d8c870' : '#22201a'} opacity={i%2===0 ? 0.5 : 1}/>
      ))}

      {/* Building C — far right, shorter */}
      <rect x="418" y="148" width="142" height="120" fill="#1e1c18"/>
      {([
        [428,162],[454,162],[490,162],[528,162],
        [428,192],[490,192],
        [454,222],[528,222],
      ] as [number,number][]).map(([x,y],i) => (
        <rect key={i} x={x} y={y} width="14" height="18"
          fill={i%3!==1 ? '#d8c870' : '#1e1c18'} opacity={i%3!==1 ? 0.45 : 1}/>
      ))}

      {/* Street lamp post */}
      <rect x="308" y="75" width="3" height="193" fill="#181614"/>
      {/* Arm */}
      <path d="M 311 82 Q 330 82 330 98" stroke="#181614" strokeWidth="2.5" fill="none"/>
      {/* Lamp head */}
      <ellipse cx="330" cy="101" rx="12" ry="5" fill="#181614"/>
      <ellipse cx="330" cy="99"  rx="8"  ry="3.5" fill="#d8c870" opacity="0.9"/>
      {/* Glow pool */}
      <ellipse cx="330" cy="150" rx="60" ry="20" fill="url(#fn-lamp-glow)"/>

      {/* Thin horizon line / building edge gap */}
      <rect x="138" y="38"  width="50" height="230" fill="#14120e" opacity="0.3"/>
      <rect x="356" y="102" width="62" height="166" fill="#14120e" opacity="0.25"/>
    </svg>
  );
}

function OldBus() {
  return (
    <svg viewBox="0 0 560 340" xmlns="http://www.w3.org/2000/svg"
      style={{ display: 'block', width: '100%', height: 'auto' }} aria-hidden="true">
      <defs>
        <linearGradient id="fn-overcast" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%"   stopColor="#c6c3bc"/>
          <stop offset="100%" stopColor="#aaa89f"/>
        </linearGradient>
      </defs>

      {/* Sky */}
      <rect width="560" height="340" fill="url(#fn-overcast)"/>

      {/* Ground */}
      <rect x="0" y="278" width="560" height="62" fill="#343028"/>
      <rect x="0" y="278" width="560" height="5"  fill="#4a4840"/>

      {/* Left building edge */}
      <rect x="0" y="60" width="50" height="218" fill="#252220" opacity="0.35"/>

      {/* Bus — main body */}
      <rect x="48"  y="148" width="372" height="122" fill="#1a1814" rx="5"/>

      {/* Bus front section */}
      <rect x="48"  y="148" width="32"  height="122" fill="#121008" rx="4"/>
      {/* Windshield */}
      <rect x="52"  y="160" width="24"  height="48"  fill="#283040" opacity="0.88" rx="2"/>

      {/* Bus rear */}
      <rect x="386" y="148" width="34"  height="122" fill="#121008" rx="4"/>
      {/* Rear window */}
      <rect x="390" y="162" width="24"  height="40"  fill="#283040" opacity="0.7" rx="2"/>

      {/* Side windows — two rows */}
      {[90,125,162,200,240,280,320,358].map((x, i) => (
        <rect key={i} x={x} y="162" width="28" height="36"
          fill="#283040" opacity={i % 4 === 0 ? 0.65 : 0.48} rx="2"/>
      ))}
      {/* Second partial row — upper transom strip */}
      <rect x="80"  y="152" width="310" height="10" fill="#1a1814" opacity="0.6"/>

      {/* Destination board */}
      <rect x="58"  y="150" width="80" height="18" fill="#0c0a08" rx="1"/>
      <rect x="60"  y="152" width="74" height="13" fill="#d8c870" opacity="0.08"/>

      {/* Trim lines */}
      <rect x="48"  y="198" width="372" height="3" fill="#383430" opacity="0.7"/>
      <rect x="48"  y="240" width="372" height="2" fill="#383430" opacity="0.45"/>

      {/* Wheels */}
      <circle cx="128" cy="272" r="30" fill="#121008"/>
      <circle cx="128" cy="272" r="19" fill="#242018"/>
      <circle cx="128" cy="272" r="9"  fill="#0c0a08"/>
      <circle cx="338" cy="272" r="30" fill="#121008"/>
      <circle cx="338" cy="272" r="19" fill="#242018"/>
      <circle cx="338" cy="272" r="9"  fill="#0c0a08"/>

      {/* Bus stop pole */}
      <rect x="460" y="118" width="4" height="160" fill="#181614"/>
      {/* Stop sign plate */}
      <rect x="440" y="118" width="44" height="28" fill="#181614" rx="2"/>
      <rect x="442" y="120" width="40" height="24" fill="#242018" rx="1"/>
      <rect x="445" y="124" width="16" height="2"  fill="#383430"/>
      <rect x="445" y="129" width="24" height="2"  fill="#383430" opacity="0.5"/>

      {/* Bench */}
      <rect x="436" y="243" width="68" height="7"  fill="#181614" rx="2"/>
      <rect x="440" y="250" width="5"  height="24" fill="#181614"/>
      <rect x="496" y="250" width="5"  height="24" fill="#181614"/>
      <rect x="438" y="228" width="68" height="5"  fill="#181614" rx="2" opacity="0.7"/>
      <rect x="440" y="218" width="5"  height="15" fill="#181614" opacity="0.7"/>
      <rect x="496" y="218" width="5"  height="15" fill="#181614" opacity="0.7"/>
    </svg>
  );
}

// ─── Hidden symbols ─────────────────────────────────────────────────────────────
// Revealed only while the photograph is detached. Not any known alphabet —
// fragments of an unknown encoding or protocol. Monochrome, partial, low opacity.

function HiddenSymbols({ visible }: { visible: boolean }) {
  return (
    <div
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        opacity: visible ? 1 : 0,
        transition: visible ? 'opacity 900ms ease 500ms' : 'opacity 400ms ease',
      }}
    >
      <svg
        viewBox="0 0 560 340"
        xmlns="http://www.w3.org/2000/svg"
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
      >
        {/* Symbol 1 — top-left: broken bracket with internal tick */}
        <g transform="translate(38, 44)" opacity="0.2" stroke="hsl(var(--foreground))" strokeWidth="1.2" fill="none">
          <polyline points="0,28 0,0 32,0 32,28"/>
          <line x1="6" y1="14" x2="26" y2="14"/>
          <line x1="16" y1="0" x2="16" y2="-7"/>
          <line x1="12" y1="-7" x2="20" y2="-7"/>
        </g>

        {/* Symbol 2 — centre: angular circuit trace with junction node */}
        <g transform="translate(236, 108)" opacity="0.18" stroke="hsl(var(--foreground))" strokeWidth="1.2" fill="none">
          <polyline points="0,0 22,0 22,16 44,16"/>
          <circle cx="22" cy="8" r="3.5"/>
          <line x1="22" y1="11.5" x2="22" y2="24"/>
          <rect x="18" y="24" width="8" height="5"/>
        </g>

        {/* Symbol 3 — bottom-left: partial radial mark */}
        <g transform="translate(68, 204)" opacity="0.17" stroke="hsl(var(--foreground))" strokeWidth="1.2" fill="none">
          <path d="M 18 0 A 18 18 0 1 1 0 18"/>
          <line x1="18" y1="4" x2="18" y2="32"/>
          <line x1="4"  y1="18" x2="32" y2="18"/>
          <circle cx="18" cy="18" r="2.5" fill="hsl(var(--foreground))" stroke="none"/>
        </g>

        {/* Symbol 4 — right: three-row status register with gap on last row */}
        <g transform="translate(388, 52)" opacity="0.19" stroke="hsl(var(--foreground))" strokeWidth="1.2" fill="none">
          <rect x="0" y="0"  width="38" height="8"/>
          <rect x="6" y="2"  width="6"  height="4" fill="hsl(var(--foreground))" stroke="none"/>
          <rect x="16" y="2" width="6"  height="4" fill="hsl(var(--foreground))" stroke="none"/>
          <rect x="0" y="13" width="38" height="8"/>
          <rect x="6" y="15" width="6"  height="4" fill="hsl(var(--foreground))" stroke="none"/>
          <rect x="0" y="26" width="18" height="8"/>
          <line x1="18" y1="30" x2="28" y2="30"/>
          <line x1="28" y1="26" x2="28" y2="34"/>
        </g>
      </svg>
    </div>
  );
}

// ─── Observation section wrapper (scroll reveal) ─────────────────────────────

function ObservationSection({
  children,
  testId,
  className,
}: {
  children: React.ReactNode;
  testId: string;
  className?: string;
}) {
  return (
    <motion.section
      data-testid={testId}
      className={className}
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={VIEWPORT_ONCE}
      transition={{ duration: 0.88, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.section>
  );
}

// ─── Page ──────────────────────────────────────────────────────────────────────

export default function FieldNotes() {
  const [phase, setPhase]           = useState<DetachPhase>('attached');
  const [clonePos, setClonePos]     = useState<V2>({ x: 0, y: 0 });
  const [originPos, setOriginPos]   = useState<V2>({ x: 0, y: 0 });
  const [imgSize, setImgSize]       = useState({ w: 0, h: 0 });
  // Animation state for the peel — driven by RAF, not CSS
  const [peel, setPeel]             = useState({ rotate: 0, dy: 0 });

  const slotRef    = useRef<HTMLDivElement>(null);
  const phaseRef   = useRef<DetachPhase>('attached');
  phaseRef.current = phase;
  const posRef     = useRef<V2>({ x: 0, y: 0 });
  const peelRafRef = useRef<number | undefined>(undefined);
  const dragOffset = useRef<V2>({ x: 0, y: 0 });

  const setTrackedPos = useCallback((pos: V2) => {
    posRef.current = pos;
    setClonePos(pos);
  }, []);

  // ── Peel animation (RAF-driven) ──────────────────────────────────────────────

  const startPeel = useCallback(() => {
    if (!slotRef.current) return;
    const rect  = slotRef.current.getBoundingClientRect();
    const orig  = { x: rect.left, y: rect.top };

    setOriginPos(orig);
    setImgSize({ w: rect.width, h: rect.height });
    setTrackedPos(orig);
    setPeel({ rotate: 0, dy: 0 });
    phaseRef.current = 'detaching';
    setPhase('detaching');

    const t0 = performance.now();

    const loop = (now: number) => {
      if (phaseRef.current !== 'detaching') return;

      const raw = Math.min((now - t0) / PEEL_DUR, 1);

      // Ease: very slow start (quadratic), then linear push, brief deceleration at end
      let ease: number;
      if (raw < 0.55) {
        ease = (raw / 0.55) * (raw / 0.55) * 0.35;
      } else if (raw < 0.85) {
        ease = 0.35 + ((raw - 0.55) / 0.30) * 0.55;
      } else {
        ease = 0.90 + ((raw - 0.85) / 0.15) * 0.10;
      }

      setPeel({ rotate: ease * SETTLE_ROT, dy: ease * SETTLE_Y });

      if (raw < 1) {
        peelRafRef.current = requestAnimationFrame(loop);
      } else {
        // Bake the translateY into position, keep only rotation in transform
        setTrackedPos({ x: orig.x, y: orig.y + SETTLE_Y });
        setPeel({ rotate: SETTLE_ROT, dy: 0 });
        phaseRef.current = 'settled';
        setPhase('settled');
      }
    };

    peelRafRef.current = requestAnimationFrame(loop);
  }, [setTrackedPos]);

  // ── Timer ────────────────────────────────────────────────────────────────────

  useEffect(() => {
    const timer = setTimeout(startPeel, PEEL_DELAY);
    return () => {
      clearTimeout(timer);
      if (peelRafRef.current !== undefined) cancelAnimationFrame(peelRafRef.current);
    };
  }, [startPeel]);

  // ── Drag handlers ────────────────────────────────────────────────────────────

  const handlePointerDown = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (phaseRef.current !== 'settled') return;
    e.preventDefault();
    dragOffset.current = {
      x: e.clientX - posRef.current.x,
      y: e.clientY - posRef.current.y,
    };
    phaseRef.current = 'dragging';
    setPhase('dragging');
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  }, []);

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (phaseRef.current !== 'dragging') return;
    setTrackedPos({
      x: e.clientX - dragOffset.current.x,
      y: e.clientY - dragOffset.current.y,
    });
  }, [setTrackedPos]);

  const handlePointerUp = useCallback((_e: React.PointerEvent<HTMLDivElement>) => {
    if (phaseRef.current !== 'dragging') return;
    const dist = Math.hypot(
      posRef.current.x - originPos.x,
      posRef.current.y - originPos.y,
    );
    if (dist < SNAP_ZONE) {
      setTrackedPos(originPos);
      phaseRef.current = 'snapping';
      setPhase('snapping');
    } else {
      phaseRef.current = 'settled';
      setPhase('settled');
    }
  }, [originPos, setTrackedPos]);

  // Fires for each transitioning property — act only on 'transform'
  const handleTransitionEnd = useCallback((e: React.TransitionEvent<HTMLDivElement>) => {
    if (e.propertyName !== 'transform') return;
    if (phaseRef.current !== 'snapping') return;
    phaseRef.current = 'restored';
    setPhase('restored');
  }, []);

  // ── Derived ──────────────────────────────────────────────────────────────────

  const isDetached = phase !== 'attached' && phase !== 'restored';

  // Clone visual transform
  const cloneTransform = (() => {
    if (phase === 'detaching') {
      return `rotate(${peel.rotate}deg) translateY(${peel.dy}px)`;
    }
    if (phase === 'settled' || phase === 'dragging') {
      return `rotate(${SETTLE_ROT}deg)`;
    }
    if (phase === 'snapping') {
      return 'rotate(0deg)';
    }
    return 'none';
  })();

  const cloneTransition = phase === 'snapping'
    ? [
        'left 620ms cubic-bezier(0.34, 1.56, 0.64, 1)',
        'top 620ms cubic-bezier(0.34, 1.56, 0.64, 1)',
        'transform 620ms cubic-bezier(0.34, 1.56, 0.64, 1)',
      ].join(', ')
    : 'none';

  // ── Render ───────────────────────────────────────────────────────────────────

  return (
    <div className="max-w-4xl" data-testid="page-field-notes">

      {/* ── Page header ─────────────────────────────────────────────────────── */}
      <motion.header
        className="mb-24 md:mb-32"
        initial="hidden"
        animate="visible"
        variants={staggerContainer}
      >
        <motion.p
          variants={staggerChild}
          className="font-sans uppercase mb-5"
          style={{
            fontSize: '0.625rem',
            letterSpacing: '0.22em',
            color: 'hsl(var(--muted-foreground) / 0.7)',
          }}
        >
          Vol.&#8202;XIV — Supplementary Record
        </motion.p>
        <motion.h1
          variants={staggerChild}
          data-testid="field-notes-title"
          style={{
            fontFamily: '"Cormorant Garamond", Georgia, serif',
            fontSize: 'clamp(2.6rem, 5vw, 5.5rem)',
            fontWeight: 400,
            lineHeight: 1.05,
            letterSpacing: '-0.02em',
            color: 'hsl(var(--foreground))',
            fontFeatureSettings: '"liga" 1, "kern" 1',
            fontOpticalSizing: 'auto',
            marginBottom: '1.5rem',
          }}
        >
          Field Notes
        </motion.h1>
        <motion.p
          variants={staggerChild}
          style={{
            fontFamily: 'var(--app-font-sans)',
            fontSize: '0.875rem',
            lineHeight: 1.75,
            color: 'hsl(var(--muted-foreground))',
            maxWidth: '26rem',
          }}
        >
          Personal observations, compiled without announced intention.<br />
          2009–present. Selection incomplete.
        </motion.p>
        <motion.div
          variants={staggerChild}
          className="mt-10"
          style={{ height: '1px', backgroundColor: 'hsl(var(--border) / 0.35)' }}
        />
      </motion.header>

      {/* ── Observation 14 — the interactive one ─────────────────────────── */}
      {/* NOTE: Pure opacity reveal only — no y-transform — to preserve slot
          getBoundingClientRect() accuracy for the peel mechanic. */}
      <motion.section
        className="mb-44"
        data-testid="observation-14"
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={VIEWPORT_ONCE}
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="mb-8 flex items-baseline gap-6">
          <span
            style={{
              fontFamily: 'var(--app-font-sans)',
              fontSize: '0.625rem',
              letterSpacing: '0.2em',
              textTransform: 'uppercase',
              color: 'hsl(var(--muted-foreground))',
            }}
          >
            Observation 14
          </span>
          <span
            style={{
              fontFamily: 'var(--app-font-sans)',
              fontSize: '0.7rem',
              color: 'hsl(var(--border))',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            November 2017
          </span>
        </div>

        {/* Image slot — the frame the photo detaches from */}
        <div
          ref={slotRef}
          className="relative mb-8"
          style={{
            border: '1px solid hsl(var(--border) / 0.5)',
            backgroundColor: 'hsl(var(--muted) / 0.2)',
          }}
        >
          {/* The photograph — invisible while detached */}
          <div
            style={{
              opacity: isDetached ? 0 : 1,
              transition: 'opacity 500ms ease',
            }}
          >
            <OfficeAtDusk />
          </div>

          {/* Hidden layer — only visible while photograph is lifted */}
          <HiddenSymbols visible={isDetached} />
        </div>

        <div className="max-w-xl">
          <h2
            style={{
              fontFamily: '"Cormorant Garamond", Georgia, serif',
              fontSize: 'clamp(1.3rem, 2.2vw, 1.85rem)',
              fontWeight: 400,
              lineHeight: 1.2,
              letterSpacing: '-0.01em',
              color: 'hsl(var(--foreground))',
              marginBottom: '1rem',
              fontFeatureSettings: '"liga" 1, "kern" 1',
            }}
          >
            Peripheral Office, late afternoon
          </h2>
          <p
            style={{
              fontFamily: '"Cormorant Garamond", Georgia, serif',
              fontSize: '1.05rem',
              lineHeight: 1.75,
              color: 'hsl(var(--foreground) / 0.72)',
              marginBottom: '0.75rem',
            }}
          >
            The workspace was cleared without announcement. The chair remained at an angle
            consistent with interrupted work. Whatever was pending is no longer pending.
          </p>
          <p
            style={{
              fontFamily: 'var(--app-font-sans)',
              fontSize: '0.65rem',
              letterSpacing: '0.14em',
              color: 'hsl(var(--muted-foreground) / 0.6)',
            }}
          >
            Ref: FN-14-A &nbsp;·&nbsp; Unidentified building, peripheral district
          </p>
        </div>
      </motion.section>

      {/* ── Observation 27 ────────────────────────────────────────────────── */}
      <ObservationSection className="mb-44" testId="observation-27">
        <div className="mb-8 flex items-baseline gap-6">
          <span
            style={{
              fontFamily: 'var(--app-font-sans)',
              fontSize: '0.625rem',
              letterSpacing: '0.2em',
              textTransform: 'uppercase',
              color: 'hsl(var(--muted-foreground))',
            }}
          >
            Observation 27
          </span>
          <span
            style={{
              fontFamily: 'var(--app-font-sans)',
              fontSize: '0.7rem',
              color: 'hsl(var(--border))',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            February 2019
          </span>
        </div>

        <div
          className="mb-8"
          style={{ border: '1px solid hsl(var(--border) / 0.45)' }}
        >
          <CityStreet />
        </div>

        <div className="max-w-xl">
          <h2
            style={{
              fontFamily: '"Cormorant Garamond", Georgia, serif',
              fontSize: 'clamp(1.3rem, 2.2vw, 1.85rem)',
              fontWeight: 400,
              lineHeight: 1.2,
              letterSpacing: '-0.01em',
              color: 'hsl(var(--foreground))',
              marginBottom: '1rem',
              fontFeatureSettings: '"liga" 1, "kern" 1',
            }}
          >
            Junction Street, winter
          </h2>
          <p
            style={{
              fontFamily: '"Cormorant Garamond", Georgia, serif',
              fontSize: '1.05rem',
              lineHeight: 1.75,
              color: 'hsl(var(--foreground) / 0.72)',
              marginBottom: '0.75rem',
            }}
          >
            The street had not been empty, technically. There were signs of recent passage —
            the lamp still on, the windows still lit. The geometry of absence takes many forms.
          </p>
          <p
            style={{
              fontFamily: 'var(--app-font-sans)',
              fontSize: '0.65rem',
              letterSpacing: '0.14em',
              color: 'hsl(var(--muted-foreground) / 0.6)',
            }}
          >
            Ref: FN-27-B &nbsp;·&nbsp; Unnamed junction, urban grid sector 7-C
          </p>
        </div>
      </ObservationSection>

      {/* ── Observation 41 ────────────────────────────────────────────────── */}
      <ObservationSection className="mb-24" testId="observation-41">
        <div className="mb-8 flex items-baseline gap-6">
          <span
            style={{
              fontFamily: 'var(--app-font-sans)',
              fontSize: '0.625rem',
              letterSpacing: '0.2em',
              textTransform: 'uppercase',
              color: 'hsl(var(--muted-foreground))',
            }}
          >
            Observation 41
          </span>
          <span
            style={{
              fontFamily: 'var(--app-font-sans)',
              fontSize: '0.7rem',
              color: 'hsl(var(--border))',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            October 2021
          </span>
        </div>

        <div
          className="mb-8"
          style={{ border: '1px solid hsl(var(--border) / 0.45)' }}
        >
          <OldBus />
        </div>

        <div className="max-w-xl">
          <h2
            style={{
              fontFamily: '"Cormorant Garamond", Georgia, serif',
              fontSize: 'clamp(1.3rem, 2.2vw, 1.85rem)',
              fontWeight: 400,
              lineHeight: 1.2,
              letterSpacing: '-0.01em',
              color: 'hsl(var(--foreground))',
              marginBottom: '1rem',
              fontFeatureSettings: '"liga" 1, "kern" 1',
            }}
          >
            Route 7, end of service
          </h2>
          <p
            style={{
              fontFamily: '"Cormorant Garamond", Georgia, serif',
              fontSize: '1.05rem',
              lineHeight: 1.75,
              color: 'hsl(var(--foreground) / 0.72)',
              marginBottom: '0.75rem',
            }}
          >
            Last recorded service. The schedule was maintained through the official
            decommissioning date. No announcement was made to the route's remaining users.
          </p>
          <p
            style={{
              fontFamily: 'var(--app-font-sans)',
              fontSize: '0.65rem',
              letterSpacing: '0.14em',
              color: 'hsl(var(--muted-foreground) / 0.6)',
            }}
          >
            Ref: FN-41-C &nbsp;·&nbsp; Route 7, final designated stop
          </p>
        </div>
      </ObservationSection>

      {/* ── Detached photograph clone — fixed, follows pointer ───────────── */}
      {isDetached && (
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onTransitionEnd={handleTransitionEnd}
          style={{
            position:   'fixed',
            left:        clonePos.x,
            top:         clonePos.y,
            width:       imgSize.w,
            height:      imgSize.h,
            zIndex:      9998,
            transform:   cloneTransform,
            transition:  cloneTransition,
            cursor:
              phase === 'settled'   ? 'grab'    :
              phase === 'dragging'  ? 'grabbing' : 'default',
            pointerEvents: phase === 'settled' || phase === 'dragging' ? 'auto' : 'none',
            boxShadow:
              phase === 'settled' || phase === 'dragging'
                ? '0 8px 28px rgba(0,0,0,0.18), 0 2px 6px rgba(0,0,0,0.10)'
                : phase === 'detaching'
                ? `0 ${Math.min(peel.dy * 0.06, 10)}px ${Math.min(peel.dy * 0.18, 24)}px rgba(0,0,0,${Math.min(peel.dy * 0.001, 0.14)})`
                : 'none',
            border: '1px solid hsl(var(--border) / 0.5)',
            backgroundColor: 'hsl(var(--muted) / 0.2)',
          }}
        >
          <OfficeAtDusk />
        </div>
      )}
    </div>
  );
}
