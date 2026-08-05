import type { Variants } from 'framer-motion';

// ─── Premium easing curve — decelerates elegantly into rest ──────────────────
// Used across all cinematic reveals. Mirrors the pacing of museum installations.
export const EASE_CINEMATIC = [0.22, 1, 0.36, 1] as const;

// ─── Page-level entry / exit ──────────────────────────────────────────────────
// Opacity-only — intentionally NO y/x/scale transform.
// Rationale: fixed-positioned gameplay elements (the falling "C", archival
// image clone, Field Notes photo clone) rely on viewport-relative
// getBoundingClientRect() coordinates. Any CSS transform on an ancestor creates
// a new containing block for position:fixed children, which offsets those
// coordinates and breaks the physics. Pure opacity crosses the same perceptual
// threshold (page materialises / dissolves) without touching layout.
export const pageVariants: Variants = {
  initial:  { opacity: 0 },
  animate:  { opacity: 1, transition: { duration: 0.62, ease: EASE_CINEMATIC } },
  exit:     { opacity: 0, transition: { duration: 0.28, ease: 'easeIn' } },
};

// ─── Scroll reveal: single element ───────────────────────────────────────────
export const fadeUp: Variants = {
  hidden:  { opacity: 0, y: 26 },
  visible: { opacity: 1, y: 0,  transition: { duration: 0.85, ease: EASE_CINEMATIC } },
};

export const fadeIn: Variants = {
  hidden:  { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.9, ease: EASE_CINEMATIC } },
};

// ─── Scroll reveal: stagger container ────────────────────────────────────────
export const staggerContainer: Variants = {
  hidden:  {},
  visible: { transition: { staggerChildren: 0.07, delayChildren: 0.05 } },
};

// ─── Stagger children (use inside staggerContainer) ──────────────────────────
export const staggerChild: Variants = {
  hidden:  { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0,  transition: { duration: 0.78, ease: EASE_CINEMATIC } },
};

// ─── Viewport options (applied once, trigger slightly before element enters) ─
export const VIEWPORT_ONCE = { once: true, margin: '-48px' } as const;
