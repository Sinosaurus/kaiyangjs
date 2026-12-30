# Changelog

This page records notable changes, performance improvements, and engineering milestones for **Kaiyang**.

## v1.0.0-beta.3

**Release Date:** 2026-12-30

### Breaking Changes

- **Unified `ViewportState` semantics (`feat!`)**: Standardized `ViewportState.x` / `ViewportState.y` across protocol, Core, Canvas, Vue, Adapter-X6, docs, and tests to **world-space viewport top-left** `(-tx / zoom, -ty / zoom)` using `cameraToViewportXY` / `viewportToCameraXY`.

### Features

- **Dual-Shell Playground Workbench**: Split the playground into an **Admin Console** (collapsible left rail for Resources / Layout / Edit, docked right inspector rail, independent bottom-left legend) and a **Big-Screen Display Mode** (`⌘⇧P` / `?shell=display`, top KPI strip, alert spotlight, auto-tour, 6 macro presets, and a 4-tab full console drawer).
- **Playground Visual & Interaction Polish**: Added theme-aware custom `UiSelect` dropdowns, unified business-blue accents, wired the official Kaiyang SVG logo, standardized toolbar/rail icon sizing, replaced inline shortcut text with a row-by-row `<kbd>` table, switched default nodes to crisp `50×50` circular `icon-label-below` styling with borderless labels, and tuned spacing/bounds across `itnet-default`, `v3-capabilities`, and `advanced-features`.
- **Standalone Canvas Runtime Decoupling**: Decoupled framework-agnostic `@kaiyangjs/canvas` runtime with 1:1 Canvas demos; added the `atlas-mesh` macro constellation preset and dynamic node spacing controls.
- **Group Visual Extents**: Included out-of-box template primitives when computing group visual extents to prevent clipping.

### Fixes & Quality

- Fixed P0/P1 findings from the monorepo code review across three batches with regression coverage (**107 test files / 792 tests passing**).
- Fixed circular node primary fill being overridden by `templateDefaults.fill` (split into status-stroked outer ring, tinted inner disc, and subtle specular rim).
- Fixed zero-DOM CI tsconfig mapping for `@kaiyangjs/canvas` and moved the Vue parity spec out of `@kaiyangjs/canvas`.

### Docs & Engineering

- Upgraded `vitepress-theme-nova` to `0.1.9` with tabbed examples; updated bilingual quick-start guides to single-package `@kaiyangjs/vue` and aligned `topokit-skill` v1.2.0.
- Added `AGENTS.md`, LF line-ending enforcement, auto-format pre-commit hook, and `scripts/publish-packages.mjs`.
- Added a non-blocking `github-release` job to `.github/workflows/publish.yml` (with automatic `--prerelease` tagging) and direct `--tag latest` publishing for `v*` tags.

---

## v1.0.0-beta.2

**Release Date:** 2026-12-27

### Changes & Release

- Improved single-package install UX with subpath re-exports across `@kaiyangjs/vue` and `@kaiyangjs/canvas`, and unified package metadata (`Kaiyang Contributors` / `MIT`).
- Added an OIDC `promote_latest_version` `workflow_dispatch` input to `.github/workflows/publish.yml`.

### Fixes & Docs

- Removed `v*` tag triggers from `.github/workflows/deploy-pages.yml` to prevent false red CI checks caused by GitHub Pages environment protection rules.
- Fixed the playground link and demo TDZ error in docs, and removed hardcoded version numbers from READMEs.

---

## v1.0.0-beta.1

**Release Date:** 2026-12-26

### Changes & Release

- Renamed npm package scope to `@kaiyangjs/*` and updated repository URLs to `Sinosaurus/kaiyangjs`.
- Added a tag-triggered npm publish workflow (`.github/workflows/publish.yml`) and synced `pnpm-lock.yaml`.
- Updated intro videos (including the English version), removed legacy TopoKit assets, and cleaned up obsolete `v3` labels in user-facing copy.

### Fixes

- Fixed the Playground link in the docs navbar double-prefixing `DOCS_BASE` on subpath deployments (e.g. GitHub Pages `/kaiyangjs/kaiyangjs/playground/?lang=en` returning 404).

### Docs

- Added bilingual Changelog pages (`/changelog` and `/en/changelog`).

---

## v1.0.0-beta.0

**Release Date:** 2026-12-26

### Features

- **Rebrand to Kaiyang**: Established the `v1.0.0-beta.0` baseline across 16 modular ESM packages.
- **Bilingual Docs & Playground**: Added full Chinese / English support across guides, API references, protocol docs, and 40+ live examples, plus dedicated tactical plotting documentation.
- **2.5D View & Macro Constellation**: Added 2.5D isometric projection view, Macro Constellation LOD clustering mode, node/group visibility semantics, and the standalone `@kaiyangjs/plugin-tactical-plot` plugin.
- **Framework-Agnostic Canvas Package**: Extracted `@kaiyangjs/canvas` from the Vue adapter for cleaner layering and reuse.
- **API & Types**: Added `view.remove` and generated `topo-protocol.d.ts` type declarations.

### Performance

- Improved WebGL2 rendering with adaptive edge LOD, collector reuse, and dense L1 arrowhead skipping (~51% lower p95 frame time on 2,000 nodes / 4,000 edges).
- Improved Canvas2D rendering by skipping dense background dashing (~77% lower p95 on 2,000 nodes / 4,000 edges).
- Eliminated minimap DOM churn and added LRU caching with ref-counted canvas cleanup.

### Quality & Engineering

- Added 460+ regression tests and split large modules across `scene`, `vue`, `collab`, `tactical-plot`, and `playground`.
- Fixed edge-connect interaction, extracted component scoped styles, DOM package tsconfig detection, and publish/tree-shaking checks.
- Aligned CI gates with `import/no-cycle`, `oxfmt`, `lefthook`, `vitest` `isolate: false`, and real-browser E2E testing.
- Removed archived `poc-r1`, added GPU benchmark script, and configured playground chunk splitting.

---

## Early Milestones

- **2026-12-20**: Added GitHub Pages CI deployment for docs and playground (`deploy-pages.yml`), Macro Constellation LOD, and bubble interactions.
- **2026-12-18**: Extracted standalone `adapter-x6`, added edge animations, delete confirmation, and dynamic SVG icon tinting.
- **2026-12-16**: Expanded animation system, renamed `ops-dark` to `dark`, and added X6-aligned examples with theme sync, fullscreen demos, and `@vue/repl` live editing.
- **2026-12-14**: Upgraded to Vite 8 (Rolldown / Oxc); added group drill-down, nested drag, z-order, focus mode, edge width scaling, and rich node badges.
- **2026-12-13**: Built VitePress 2 + `vitepress-theme-nova` documentation site with live `<demo>` previews.
- **2026-12-12**: Initialized monorepo workspace, zero-DOM microkernel, scene picking, routing, async layout, WebGL2/Canvas2D rendering, SVG/PNG exporters, built-in plugins, and 10k-node SLA harness.
