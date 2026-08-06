import { useEffect, useRef } from 'react';

/**
 * TitleShatter — a one-shot particle disintegration of the hero title.
 *
 * Renders a full-viewport <canvas> overlay, draws "THE LAST WEBSITE" into an
 * offscreen buffer, reads its pixels, and blows them apart as drifting embers.
 * Pure Canvas 2D — no libraries. Fires once on mount, then removes itself.
 *
 * This does NOT touch the existing "C" fall physics. It is a visual layer that
 * sits above the page for ~2.5s of opening devastation, then fades out.
 */

interface Particle {
  x: number; y: number; vx: number; vy: number;
  g: number; life: number; dl: number; s: number; warm: boolean;
}

export default function TitleShatter({
  trigger,
  onDone,
}: {
  /** When this flips true, the shatter runs. */
  trigger: boolean;
  onDone?: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ranRef = useRef(false);

  useEffect(() => {
    if (!trigger || ranRef.current) return;
    ranRef.current = true;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = window.innerWidth;
    const H = window.innerHeight;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // ── Rasterise the title into an offscreen buffer ─────────────────────────
    const buf = document.createElement('canvas');
    buf.width = W;
    buf.height = H;
    const bx = buf.getContext('2d')!;
    bx.fillStyle = '#1a1712';
    bx.textAlign = 'center';
    bx.textBaseline = 'middle';

    const size = Math.min(W * 0.11, 150);
    bx.font = `600 ${size}px "Cormorant Garamond", Georgia, serif`;
    const cx = W / 2;
    const cy = H * 0.42;
    bx.fillText('THE LAST', cx, cy - size * 0.55);
    bx.fillText('WEBSITE', cx, cy + size * 0.55);

    const data = bx.getImageData(0, 0, W, H).data;

    // ── Seed particles from lit pixels ───────────────────────────────────────
    const particles: Particle[] = [];
    const step = 3;
    for (let y = 0; y < H; y += step) {
      for (let x = 0; x < W; x += step) {
        if (data[(y * W + x) * 4 + 3] > 128) {
          // radial blast outward from centre + upward drift
          const ang = Math.atan2(y - cy, x - cx) + (Math.random() - 0.5) * 0.9;
          const sp = 1.5 + Math.random() * 6.5;
          particles.push({
            x, y,
            vx: Math.cos(ang) * sp,
            vy: Math.sin(ang) * sp - 1.5,
            g: 0.05 + Math.random() * 0.06,
            life: 1,
            dl: 0.004 + Math.random() * 0.008,
            s: 0.8 + Math.random() * 2.2,
            warm: Math.random() < 0.6,
          });
        }
      }
    }

    let raf = 0;
    const start = performance.now();

    const loop = (now: number) => {
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      let alive = 0;
      for (const p of particles) {
        if (p.life <= 0) continue;
        alive++;
        p.vy += p.g;
        p.x += p.vx;
        p.y += p.vy;
        p.life -= p.dl;
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.warm ? 'rgb(230,150,80)' : 'rgb(215,225,240)';
        ctx.fillRect(p.x, p.y, p.s, p.s);
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';

      if (alive > 0 && now - start < 4000) {
        raf = requestAnimationFrame(loop);
      } else {
        ctx.clearRect(0, 0, W, H);
        onDone?.();
      }
    };
    raf = requestAnimationFrame(loop);

    return () => cancelAnimationFrame(raf);
  }, [trigger, onDone]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: 9999,
      }}
    />
  );
}
