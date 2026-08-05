---
name: Page transition transforms break fixed gameplay
description: CSS transforms on a route wrapper create a new containing block for position:fixed children, breaking getBoundingClientRect-based mechanics.
---

**Rule:** Any CSS transform (translate, scale, rotate, etc.) on an ancestor element creates a new containing block for `position: fixed` descendants. This means fixed elements are no longer positioned relative to the viewport — they're positioned relative to the transformed ancestor. getBoundingClientRect() returns correct viewport coordinates, but the fixed elements no longer respect them.

**Why it matters here:** The Home page "C" falling mechanic and Field Notes photo detachment both:
- Use `getBoundingClientRect()` to capture positions in viewport space
- Place clone elements as `position: fixed` at those viewport coordinates

If the page-level Framer Motion route wrapper has `initial={{ opacity: 0, y: 18 }}`, the `y: 18` transform breaks fixed-element alignment.

**How to apply:** 
- Page transitions: use **opacity-only** (`initial={{ opacity: 0 }}`, `animate={{ opacity: 1 }}`)
- No y/x/scale transforms on any element that is an ancestor of fixed-position gameplay clones
- This is documented in `src/lib/animations.ts` in the pageVariants export
