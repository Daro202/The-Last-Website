---
name: Lenis smooth scroll installation
description: Lenis was added to the workspace pnpm catalog; required pnpm install --force to properly symlink.
---

**How to apply:** When adding new packages to the pnpm workspace catalog:
1. Add the version to `catalog:` in `pnpm-workspace.yaml`
2. Add `"lenis": "catalog:"` to the artifact's `package.json`
3. Run `pnpm install` first — if the symlink doesn't appear in `node_modules/`, run `pnpm install --force`
4. The artifact's local `node_modules/` (e.g. `artifacts/the-last-website/node_modules/lenis`) is where Vite finds it

**Lenis usage pattern in this project:**
- Initialized once in `App.tsx` `useEffect` with its own RAF loop
- Does NOT conflict with GSAP RAF loops or gameplay `requestAnimationFrame` loops
- `smoothWheel: true`, `duration: 1.25`, exponential ease-out easing
- `scroll-behavior: smooth` removed from CSS (Lenis handles it)
