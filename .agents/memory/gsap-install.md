---
name: GSAP installation
description: How to add GSAP to a pnpm workspace artifact in this project.
---

GSAP was not pre-installed in the workspace. 

**How to apply:**
1. Add `gsap: ^3.12.7` to the `catalog:` section of `pnpm-workspace.yaml`
2. Add `"gsap": "catalog:"` to the artifact's `package.json` dependencies
3. Run `pnpm add gsap --filter @workspace/<artifact-name>` to install and link
4. Vite will auto-optimize on next HMR cycle ("new dependencies optimized: gsap")

**Why:** The project uses a pnpm workspace catalog pattern for all shared dependencies. Direct `pnpm add` without the catalog works too but bypasses version consistency.

**SVG attribute animation with GSAP:** Use `attr: { scale: value }` wrapper to animate SVG attributes (e.g. feDisplacementMap scale). Without the `attr` wrapper, GSAP interprets `scale` as a CSS transform property, not an SVG attribute.
