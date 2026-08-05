---
name: SVG clipPath coordinate space
description: SVG clip paths use userSpaceOnUse by default — clip rect coordinates are in the parent SVG coordinate system, not the clipped element's local transform space.
---

**Rule:** When a `<g>` element has a `transform="translate(cx, cy)"` and a `clipPath`, the clip path's rect coordinates are in the SVG's coordinate system (unless `clipPathUnits="objectBoundingBox"` is set).

**Why this matters:** If you position an icicle group at `translate(400, 175)` and want the clip rect to start at the group's origin (y=0 local = y=175 SVG), the clip rect's `y` attribute must be `175` (SVG space), not `0` (local space).

**How to apply:** Use GSAP `attr` to set clip rect position in SVG space at the same time you set the group transform:
```typescript
group.setAttribute('transform', `translate(${centerX}, ${textBot})`);
gsap.set(clipRect, { attr: { x: centerX - hw - 6, y: textBot, width: (hw+6)*2, height: 0 } });
// Then animate:
gsap.to(clipRect, { attr: { height: icicleLength }, ease: 'power1.inOut' });
```

**Alternative:** `clipPathUnits="objectBoundingBox"` lets you use 0–1 normalized coords relative to the element's bbox, but is harder to control precisely for growing effects.
