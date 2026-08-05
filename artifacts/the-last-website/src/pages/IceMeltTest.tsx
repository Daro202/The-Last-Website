/**
 * IceMeltTest — isolated visual proof of concept
 * ─────────────────────────────────────────────────────────────────────────────
 * A heading that appears as dark translucent ice and melts physically.
 *
 * Effect layers (back → front):
 *   1. Faint blue inner-glow behind the text
 *   2. Text lower copy — displacement-filtered (melting edge)
 *   3. Text upper copy — no filter (crisp)
 *   4. Icicle paths per selected glyph, revealed top-to-bottom via animated clipPath
 *   5. Droplet ellipses that detach from icicle tips and fall
 *
 * Technology: SVG + GSAP timelines. No WebGL, no jitter, no RGB shift.
 * Motion is slow, heavy, continuous — ice in a warm room.
 *
 * Does NOT modify production state, WorldState, or any production component.
 */

import React, { useRef, useEffect, useCallback, useState, type FC } from 'react';
import gsap from 'gsap';

// ─── Heading & SVG viewport ────────────────────────────────────────────────────

const HEADING = 'The Cartography of Silence';

const VB_W  = 1200;   // SVG viewBox width
const VB_H  = 440;    // SVG viewBox height
const TX    = 78;     // text x
const TY    = 168;    // text baseline y
const TSIZE = 82;     // font-size (SVG units)
const TLEN  = 1044;   // textLength — forces horizontal span

// Character indices in HEADING that sprout icicles.
// "The Cartography of Silence"
//  0   4              19
// T=0 C=4 g=9 p=12 y=14 S=19
const ICICLE_CHARS = [4, 9, 12, 14, 19] as const;
const N_ICICLES    = ICICLE_CHARS.length;
const MAX_DROPS    = 4; // allocated slots per icicle (controls.dropletCount ≤ MAX_DROPS)

// ─── Icicle path generator ────────────────────────────────────────────────────
// Coordinates are in the icicle group's LOCAL space:
//   origin (0,0) = centre of icicle base (= letter bottom in SVG space)
//   tip at y = length
//
// Designed so that revealing via an animated clipPath (height 0 → length)
// gives a clean "growing downward" effect without transform distortion.

function icicleD(hw: number, length: number): string {
  if (hw <= 0 || length <= 0) return 'M 0,0 Z';
  const L = length;

  // Left-side control geometry
  const lBase   = -hw;
  const lBulge  = -hw * 0.76;   const lBulgeY  = L * 0.31;
  const lConstr = -hw * 0.36;   const lConstrY = L * 0.63;

  // Right-side control geometry (slight asymmetry for naturalism)
  const rBase   =  hw;
  const rBulge  =  hw * 0.70;   const rBulgeY  = L * 0.31;
  const rConstr =  hw * 0.34;   const rConstrY = L * 0.63;

  const bY0 = L * 0.10;  // intermediate point for smooth base join

  return [
    `M ${lBase},0`,
    // left side: base → bulge
    `C ${lBase},${bY0}  ${lBulge},${lBulgeY * 0.65}  ${lBulge},${lBulgeY}`,
    // left side: bulge → constriction
    `C ${lBulge},${lBulgeY + (lConstrY - lBulgeY) * 0.38}  ${lConstr},${lConstrY - (lConstrY - lBulgeY) * 0.10}  ${lConstr},${lConstrY}`,
    // left side: constriction → tip
    `C ${lConstr},${lConstrY + (L - lConstrY) * 0.50}  0,${L * 0.93}  0,${L}`,
    // right side: tip → constriction
    `C 0,${L * 0.93}  ${rConstr},${rConstrY + (L - rConstrY) * 0.50}  ${rConstr},${rConstrY}`,
    // right side: constriction → bulge
    `C ${rConstr},${rConstrY - (rConstrY - rBulgeY) * 0.10}  ${rBulge},${rBulgeY + (rBulgeY * 0.38)}  ${rBulge},${rBulgeY}`,
    // right side: bulge → base
    `C ${rBulge},${lBulgeY * 0.65}  ${rBase},${bY0}  ${rBase},0`,
    'Z',
  ].join(' ');
}

// ─── Parameter types & defaults ───────────────────────────────────────────────

interface Params {
  duration:     number;   // total melt duration, seconds
  icicleLength: number;   // max icicle length, SVG px
  dropletCount: number;   // droplets per icicle (0–MAX_DROPS)
  materialLoss: number;   // fraction of letter height that melts away (0–0.45)
  transparency: number;   // ice body opacity (0.50–1.00)
}

const DEFAULTS: Params = {
  duration:     42,
  icicleLength: 92,
  dropletCount: 2,
  materialLoss: 0.20,
  transparency: 0.88,
};

// ─── Slider row ───────────────────────────────────────────────────────────────

const labelStyle: React.CSSProperties = {
  fontFamily:    'var(--app-font-sans)',
  fontSize:      '0.63rem',
  letterSpacing: '0.13em',
  textTransform: 'uppercase',
  color:         'hsl(var(--foreground) / 0.58)',
  width:         '128px',
  flexShrink:    0,
};
const valueStyle: React.CSSProperties = {
  fontFamily:        'var(--app-font-sans)',
  fontSize:          '0.63rem',
  color:             'hsl(var(--muted-foreground))',
  width:             '52px',
  textAlign:         'right',
  fontVariantNumeric:'tabular-nums',
};

interface SliderRowProps {
  label:    string;
  name:     keyof Params;
  min:      number; max: number; step: number;
  value:    number;
  fmt?:     (v: number) => string;
  onChange: (name: keyof Params, v: number) => void;
}
const SliderRow: FC<SliderRowProps> = ({ label, name, min, max, step, value, fmt, onChange }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', marginBottom: '0.7rem' }}>
    <span style={labelStyle}>{label}</span>
    <input
      type="range" min={min} max={max} step={step} value={value}
      onChange={e => onChange(name, parseFloat(e.target.value))}
      style={{ flex: 1, accentColor: 'hsl(var(--accent))' }}
    />
    <span style={valueStyle}>{fmt ? fmt(value) : value}</span>
  </div>
);

// ─── IceMeltTest page ─────────────────────────────────────────────────────────

export default function IceMeltTest() {
  const svgRef  = useRef<SVGSVGElement>(null);
  const textRef = useRef<SVGTextElement>(null);  // the crisp upper text — used for metrics
  const tlRef   = useRef<gsap.core.Timeline | null>(null);

  const [params, setParams] = useState<Params>(DEFAULTS);
  const [status, setStatus] = useState<'idle' | 'playing' | 'done'>('idle');
  const statusRef = useRef(status);
  statusRef.current = status;

  const updateParam = useCallback((name: keyof Params, v: number) => {
    setParams(prev => ({ ...prev, [name]: v }));
  }, []);

  // ── build() — imperatively sets up SVG and constructs the GSAP timeline ──────
  // Called on mount and whenever params change (this resets the animation).
  const build = useCallback(() => {
    const svg  = svgRef.current;
    const text = textRef.current;
    if (!svg || !text) return;

    // Kill any running animation
    tlRef.current?.kill();
    setStatus('idle');

    // ── Measure text ──────────────────────────────────────────────────────────
    const bbox    = text.getBBox();
    const textTop = bbox.y;
    const textBot = bbox.y + bbox.height;

    // Vertical split: above splitY = crisp upper text,
    //                  below splitY = filtered lower text (melting zone).
    // ~68% from top = just above the x-height/baseline area.
    const splitFrac = 0.68;
    const splitY    = textTop + bbox.height * splitFrac;

    // ── Initialise clip rects ─────────────────────────────────────────────────
    const upperRect = svg.getElementById('upper-rect') as SVGRectElement;
    const lowerRect = svg.getElementById('lower-rect') as SVGRectElement;
    if (upperRect) gsap.set(upperRect, { attr: { y: textTop - 30, height: splitY - textTop + 30 } });
    if (lowerRect) gsap.set(lowerRect, { attr: { y: splitY,       height: textBot - splitY + 12 } });

    // ── Reset filter displacement ─────────────────────────────────────────────
    const displace = svg.getElementById('displace');
    if (displace) gsap.set(displace, { attr: { scale: 0 } });

    // ── Reset text opacity ────────────────────────────────────────────────────
    const textEls = [
      svg.getElementById('text-upper'),
      svg.getElementById('text-lower'),
      svg.getElementById('text-glow'),
    ].filter(Boolean);
    gsap.set(textEls, { opacity: params.transparency });

    // ── Measure per-character extents → icicle geometry ─────────────────────
    type IcicleData = { centerX: number; hw: number };
    const icicles: IcicleData[] = [];

    (ICICLE_CHARS as readonly number[]).forEach((ci, i) => {
      let ext: DOMRect;
      try { ext = text.getExtentOfChar(ci); } catch { return; }

      const centerX = ext.x + ext.width / 2;
      const hw      = ext.width * 0.26;   // icicle base half-width
      icicles.push({ centerX, hw });

      // Position the icicle group at (centerX, textBot) in SVG space
      const group = svg.getElementById(`ig-${i}`);
      if (group) {
        group.setAttribute('transform', `translate(${centerX}, ${textBot})`);
        gsap.set(group, { opacity: 0 });
      }

      // Set path shape (icicle path is in group's local coords, tip at y=icicleLength)
      const d = icicleD(hw, params.icicleLength);
      ['ip', 'isp'].forEach(prefix => {
        const el = svg.getElementById(`${prefix}-${i}`);
        if (el) el.setAttribute('d', d);
      });

      // Position and reset the reveal clipPath rect (SVG/userSpaceOnUse coords)
      const cr = svg.getElementById(`icr-${i}`) as SVGRectElement;
      if (cr) {
        gsap.set(cr, {
          attr: {
            x:      centerX - hw - 6,
            y:      textBot,
            width:  (hw + 6) * 2,
            height: 0,
          },
        });
      }
    });

    // ── Reset droplets ────────────────────────────────────────────────────────
    icicles.forEach(({ centerX }, ii) => {
      for (let d = 0; d < MAX_DROPS; d++) {
        const el = svg.getElementById(`drop-${ii}-${d}`);
        if (!el) continue;
        gsap.set(el, {
          attr:    { cx: centerX, cy: textBot + params.icicleLength, rx: 3.8, ry: 5 },
          opacity: 0,
        });
      }
    });

    // ── Build GSAP timeline ───────────────────────────────────────────────────
    const D  = params.duration;
    const tl = gsap.timeline({ paused: true, onComplete: () => setStatus('done') });

    // ─ Phase 1: Edge softening via displacement map (0 → 65% of duration)
    if (displace) {
      tl.to(displace, {
        attr:     { scale: 15 },
        duration: D * 0.65,
        ease:     'power1.inOut',
      }, 0);
    }

    // ─ Phase 2: Icicles nucleate and grow (staggered, starting at 8–40%)
    icicles.forEach(({ centerX, hw }, i) => {
      const group = svg.getElementById(`ig-${i}`);
      const cr    = svg.getElementById(`icr-${i}`) as SVGRectElement;
      if (!group || !cr) return;

      const startAt  = D * (0.08 + i * 0.055);
      const growDur  = D * (0.36 + (i % 2) * 0.07);

      // Fade in slightly before growth so it doesn't pop
      tl.to(group, { opacity: 1, duration: D * 0.04 }, startAt);

      // Grow the clip rect height = reveal icicle downward
      tl.to(cr, {
        attr:     { height: params.icicleLength + 4 },
        duration: growDur,
        ease:     'power1.inOut',
      }, startAt);

      // Simultaneously narrow the icicle base slightly (ice sharpens as it forms)
      // by re-drawing path with slightly thinner hw — approximated by scaling x on group
      // (kept subtle: 0.95 final scaleX for slight tapering feel)
      tl.to(group, { scaleX: 0.92, duration: growDur * 0.8, ease: 'power1.out' }, startAt + growDur * 0.3);
    });

    // ─ Phase 3: Droplets detach and fall (40–90%)
    icicles.forEach(({ centerX }, ii) => {
      const tipY = textBot + params.icicleLength;
      const n    = Math.min(params.dropletCount, MAX_DROPS);

      for (let d = 0; d < n; d++) {
        const el = svg.getElementById(`drop-${ii}-${d}`);
        if (!el) continue;

        const detachAt = D * (0.40 + ii * 0.055 + d * 0.10);
        const fallDur  = D * 0.055 + d * (D * 0.008);
        const fallDist = 72 + d * 24 + ii * 6;
        // Slight drift as surface tension breaks — slow, not jittery
        const driftX   = (d % 2 === 0 ? 1 : -1) * (2 + ii * 0.5);

        // Appear at tip
        tl.set(el, { opacity: 0.9, attr: { cx: centerX, cy: tipY } }, detachAt);
        // Fall with gravity ease + elongation
        tl.to(el, {
          attr:    { cy: `+=${fallDist}`, cx: `+=${driftX}`, ry: 7, rx: 3 },
          opacity: 0,
          duration: fallDur,
          ease:    'power2.in',
        }, detachAt);
      }
    });

    // ─ Phase 4: Material loss — lower clip shrinks so letter bottom recedes (50–100%)
    if (lowerRect) {
      const lossH = bbox.height * params.materialLoss;
      tl.to(lowerRect, {
        attr:     { height: `-=${lossH}` },
        duration: D * 0.50,
        ease:     'power1.inOut',
      }, D * 0.50);
    }

    tlRef.current = tl;
  }, [params]);

  // Build (reset) whenever params change — also runs on initial mount
  useEffect(() => {
    const raf = requestAnimationFrame(() => build());
    return () => cancelAnimationFrame(raf);
  }, [build]);

  const handlePlay = useCallback(() => {
    const tl = tlRef.current;
    if (!tl) return;
    if (statusRef.current === 'playing') {
      tl.pause();
      setStatus('idle');
    } else {
      tl.play();
      setStatus('playing');
    }
  }, []);

  const handleReset = useCallback(() => {
    build();
  }, [build]);

  // ── Render ───────────────────────────────────────────────────────────────────

  return (
    <div style={{ maxWidth: '1300px', margin: '0 auto', padding: '3rem 2rem 8rem' }}>

      {/* ── Page label ──────────────────────────────────────────────────── */}
      <div style={{ marginBottom: '2.5rem' }}>
        <p style={{
          fontFamily: 'var(--app-font-sans)', fontSize: '0.6rem',
          letterSpacing: '0.22em', textTransform: 'uppercase',
          color: 'hsl(var(--muted-foreground) / 0.6)', marginBottom: '0.5rem',
        }}>
          Visual Test — Ice Melt Heading
        </p>
        <p style={{
          fontFamily: '"Cormorant Garamond", Georgia, serif',
          fontSize: '1.05rem', fontStyle: 'italic',
          color: 'hsl(var(--foreground) / 0.45)',
        }}>
          Isolated proof of concept · not connected to WorldState
        </p>
      </div>

      {/* ── SVG stage ───────────────────────────────────────────────────── */}
      <div style={{
        border:     '1px solid hsl(var(--border) / 0.35)',
        background: 'hsl(var(--background))',
        overflow:   'hidden',
        marginBottom: '1.75rem',
        position:   'relative',
      }}>
        <svg
          ref={svgRef}
          viewBox={`0 0 ${VB_W} ${VB_H}`}
          style={{ display: 'block', width: '100%', height: 'auto' }}
          aria-label="Ice melt heading"
        >
          <defs>
            {/* ── Ice letter fill ───────────────────────────────────────── */}
            <linearGradient id="ice-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%"   stopColor="#0b1b36" stopOpacity="1"/>
              <stop offset="55%"  stopColor="#0e2040" stopOpacity="0.97"/>
              <stop offset="100%" stopColor="#14284c" stopOpacity="0.93"/>
            </linearGradient>

            {/* ── Icicle body gradient: dense at base, transparent at tip ─ */}
            <linearGradient id="icicle-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%"   stopColor="#132848" stopOpacity="0.92"/>
              <stop offset="38%"  stopColor="#0c1e3c" stopOpacity="0.84"/>
              <stop offset="72%"  stopColor="#071428" stopOpacity="0.64"/>
              <stop offset="100%" stopColor="#040e1c" stopOpacity="0.22"/>
            </linearGradient>

            {/* ── Icicle left-edge specular: cold blue glint ────────────── */}
            <linearGradient id="ice-spec-x" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%"   stopColor="#8ec4f8" stopOpacity="0.0"/>
              <stop offset="12%"  stopColor="#b8dcff" stopOpacity="0.36"/>
              <stop offset="28%"  stopColor="#8ec4f8" stopOpacity="0.10"/>
              <stop offset="100%" stopColor="#8ec4f8" stopOpacity="0.0"/>
            </linearGradient>

            {/* ── Droplet radial fill ───────────────────────────────────── */}
            <radialGradient id="droplet-fill" cx="32%" cy="28%" r="68%">
              <stop offset="0%"   stopColor="#6aaee8" stopOpacity="0.60"/>
              <stop offset="100%" stopColor="#091428" stopOpacity="0.92"/>
            </radialGradient>

            {/* ── Edge-melt displacement filter ─────────────────────────── */}
            {/*    Applied only to the lower portion (via clipPath on text-lower) */}
            {/*    xChannelSelector G gives gentle lateral drift,                */}
            {/*    yChannelSelector R gives the heavy downward sag.              */}
            <filter id="melt-filter" x="-10%" y="-10%" width="120%" height="160%">
              <feTurbulence
                type="fractalNoise"
                baseFrequency="0.015 0.058"
                numOctaves="4"
                seed="13"
                result="noise"
              />
              <feDisplacementMap
                id="displace"
                in="SourceGraphic"
                in2="noise"
                scale="0"
                xChannelSelector="G"
                yChannelSelector="R"
              />
            </filter>

            {/* ── Ice inner-glow filter ─────────────────────────────────── */}
            {/*    Blurred blue halo gives depth — "light inside the ice."   */}
            <filter id="glow-filter" x="-8%" y="-20%" width="116%" height="140%">
              <feGaussianBlur stdDeviation="9" result="blur"/>
              <feColorMatrix
                type="matrix"
                values="0 0 0 0 0.14  0 0 0 0 0.34  0 0 0 0 0.80  0 0 0 0.28 0"
                result="blue-glow"
              />
              <feMerge>
                <feMergeNode in="blue-glow"/>
                <feMergeNode in="SourceGraphic"/>
              </feMerge>
            </filter>

            {/* ── Clip: upper portion of text (crisp half) ─────────────── */}
            <clipPath id="upper-clip">
              <rect id="upper-rect" x="-80" y="0" width={VB_W + 160} height="200"/>
            </clipPath>

            {/* ── Clip: lower portion of text (melting half) ───────────── */}
            <clipPath id="lower-clip">
              <rect id="lower-rect" x="-80" y="120" width={VB_W + 160} height="80"/>
            </clipPath>

            {/* ── Per-icicle clipPaths (reveal by height animation) ─────── */}
            {/*    userSpaceOnUse: rect coords are in SVG coordinate space.  */}
            {(ICICLE_CHARS as readonly number[]).map((_, i) => (
              <clipPath key={i} id={`icp-${i}`} clipPathUnits="userSpaceOnUse">
                <rect id={`icr-${i}`} x="0" y="0" width="0" height="0"/>
              </clipPath>
            ))}
          </defs>

          {/* ── Subtle horizon rule beneath the text ────────────────────── */}
          <line
            x1={TX} y1={TY + 10} x2={VB_W - TX} y2={TY + 10}
            stroke="hsl(var(--border))"
            strokeWidth="0.5"
            opacity="0.25"
          />

          {/* ── Inner-glow layer (blurred dark-blue echo of the text) ───── */}
          <text
            id="text-glow"
            x={TX} y={TY}
            fontSize={TSIZE}
            fontFamily='"Cormorant Garamond", Georgia, serif'
            fontWeight="400"
            textLength={TLEN}
            lengthAdjust="spacing"
            fill="#1a3a78"
            filter="url(#glow-filter)"
            style={{ opacity: 0.22, pointerEvents: 'none' }}
          >
            {HEADING}
          </text>

          {/* ── Text: lower half — melt filter applied ───────────────────── */}
          <text
            id="text-lower"
            x={TX} y={TY}
            fontSize={TSIZE}
            fontFamily='"Cormorant Garamond", Georgia, serif'
            fontWeight="400"
            textLength={TLEN}
            lengthAdjust="spacing"
            fill="url(#ice-fill)"
            filter="url(#melt-filter)"
            clipPath="url(#lower-clip)"
            style={{ pointerEvents: 'none' }}
          >
            {HEADING}
          </text>

          {/* ── Text: upper half — crisp, no filter ─────────────────────── */}
          {/*    This element is also used for metric measurements (textRef). */}
          <text
            ref={textRef}
            id="text-upper"
            x={TX} y={TY}
            fontSize={TSIZE}
            fontFamily='"Cormorant Garamond", Georgia, serif'
            fontWeight="400"
            textLength={TLEN}
            lengthAdjust="spacing"
            fill="url(#ice-fill)"
            clipPath="url(#upper-clip)"
            style={{ pointerEvents: 'none' }}
          >
            {HEADING}
          </text>

          {/* ── Icicle groups ─────────────────────────────────────────────── */}
          {/*    Each group is translated by GSAP to the character's center.  */}
          {/*    The path is in local coords (y=0 at top, y=length at tip).   */}
          {/*    clipPath reveals the icicle top-to-bottom via height anim.   */}
          {(ICICLE_CHARS as readonly number[]).map((_, i) => (
            <g
              key={i}
              id={`ig-${i}`}
              clipPath={`url(#icp-${i})`}
              style={{ opacity: 0 }}
            >
              {/* Main icicle body */}
              <path id={`ip-${i}`} d="M 0,0 Z" fill="url(#icicle-fill)"/>
              {/* Cold-edge specular glint (left side of icicle) */}
              <path id={`isp-${i}`} d="M 0,0 Z" fill="url(#ice-spec-x)" opacity="0.75"/>
            </g>
          ))}

          {/* ── Droplets ─────────────────────────────────────────────────── */}
          {/*    Pre-allocated slots; GSAP controls opacity + position.       */}
          {(ICICLE_CHARS as readonly number[]).map((_, i) =>
            Array.from({ length: MAX_DROPS }, (__, d) => (
              <ellipse
                key={`${i}-${d}`}
                id={`drop-${i}-${d}`}
                cx="0" cy="0"
                rx="3.8" ry="5"
                fill="url(#droplet-fill)"
                style={{ opacity: 0 }}
              />
            ))
          )}

          {/* ── Frame / attribution ───────────────────────────────────────── */}
          <text
            x={VB_W - TX}
            y={VB_H - 18}
            fontSize="11"
            fontFamily="var(--app-font-sans)"
            fill="hsl(var(--muted-foreground))"
            textAnchor="end"
            opacity="0.4"
            style={{ letterSpacing: '0.14em' }}
          >
            VISUAL TEST · NOT CONNECTED TO PRODUCTION
          </text>
        </svg>
      </div>

      {/* ── Transport controls ───────────────────────────────────────────── */}
      <div style={{ display: 'flex', gap: '0.85rem', alignItems: 'center', marginBottom: '2.5rem' }}>
        <button
          onClick={handlePlay}
          style={{
            fontFamily:    'var(--app-font-sans)',
            fontSize:      '0.65rem',
            letterSpacing: '0.16em',
            textTransform: 'uppercase',
            padding:       '0.65rem 1.6rem',
            background:    'hsl(var(--foreground))',
            color:         'hsl(var(--background))',
            border:        'none',
            cursor:        'pointer',
          }}
        >
          {status === 'playing' ? 'Pause' : status === 'done' ? 'Play Again' : 'Play Melt'}
        </button>
        <button
          onClick={handleReset}
          style={{
            fontFamily:    'var(--app-font-sans)',
            fontSize:      '0.65rem',
            letterSpacing: '0.16em',
            textTransform: 'uppercase',
            padding:       '0.65rem 1.6rem',
            background:    'transparent',
            color:         'hsl(var(--foreground) / 0.55)',
            border:        '1px solid hsl(var(--border) / 0.7)',
            cursor:        'pointer',
          }}
        >
          Reset
        </button>
        <span style={{
          fontFamily:    'var(--app-font-sans)',
          fontSize:      '0.62rem',
          letterSpacing: '0.12em',
          color:         'hsl(var(--muted-foreground))',
        }}>
          {status === 'playing'
            ? `· melting (${params.duration}s total)`
            : status === 'done'
            ? '· complete'
            : '· ready — slider changes reset the animation'}
        </span>
      </div>

      {/* ── Parameter sliders ────────────────────────────────────────────── */}
      <div style={{
        padding:    '1.5rem 2rem',
        border:     '1px solid hsl(var(--border) / 0.3)',
        background: 'hsl(var(--muted) / 0.18)',
        maxWidth:   '580px',
      }}>
        <p style={{
          fontFamily:    'var(--app-font-sans)',
          fontSize:      '0.58rem',
          letterSpacing: '0.2em',
          textTransform: 'uppercase',
          color:         'hsl(var(--muted-foreground) / 0.75)',
          marginBottom:  '1.3rem',
        }}>
          Parameters
        </p>
        <SliderRow
          label="Melt Duration"  name="duration"
          min={8} max={120} step={2} value={params.duration}
          fmt={v => `${v}s`} onChange={updateParam}
        />
        <SliderRow
          label="Icicle Length"  name="icicleLength"
          min={20} max={160} step={4} value={params.icicleLength}
          fmt={v => `${Math.round(v)}px`} onChange={updateParam}
        />
        <SliderRow
          label="Droplets"       name="dropletCount"
          min={0} max={MAX_DROPS} step={1} value={params.dropletCount}
          onChange={updateParam}
        />
        <SliderRow
          label="Material Loss"  name="materialLoss"
          min={0} max={0.45} step={0.01} value={params.materialLoss}
          fmt={v => `${Math.round(v * 100)}%`} onChange={updateParam}
        />
        <SliderRow
          label="Transparency"   name="transparency"
          min={0.5} max={1.0} step={0.01} value={params.transparency}
          fmt={v => `${Math.round(v * 100)}%`} onChange={updateParam}
        />
      </div>
    </div>
  );
}
