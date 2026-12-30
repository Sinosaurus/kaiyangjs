# AGENTS.md

Repository guide for AI coding agents working in **Kaiyang (开阳)** (`@kaiyangjs/*`).

## Repository Facts

- **GitHub**: `Sinosaurus/kaiyangjs` (`git@github.com:Sinosaurus/kaiyangjs.git`)
- **npm Scope**: `@kaiyangjs/*` (16 publishable ESM packages under `packages/**`; `@kaiyangjs/testing` is `private: true` and must never be published)
- **Docs & Playground**: `https://sinosaurus.github.io/kaiyangjs/`
- **Package Manager**: `pnpm@10.21.0` (Node `>= 20.0.0`)
- **Author / License**: `Kaiyang Contributors` / `MIT`

## Architecture & Packaging Rules

- **Single-package install UX (do not regress)**:
  - `@kaiyangjs/vue` declares `core`, `scene`, `canvas`, `layout`, `export-png`, `export-svg`, and `adapter-kit` as `dependencies`, and re-exports them via subpaths (`./core`, `./scene`, `./canvas`, `./layout`, `./export-png`, `./export-svg`) plus top-level `createTopoEngine`, `createI18nProvider`, `TelemetryCollector`, and core types.
  - `@kaiyangjs/canvas` re-exports `./core`, `./scene`, and `./export-png`.
  - Keep optional/domain/heavy packages (`preset-itnet`, `plugin-*`, `collab-yjs`, `adapter-x6`) out of `@kaiyangjs/vue` and `@kaiyangjs/core` `dependencies`.
- **Subpath builds**: `scripts/build-packages.mjs` reads every subpath in each package's `package.json#exports` and builds its `src/<stem>.ts` entry automatically. `scripts/check-publish.mjs` verifies that every declared export's `.js` and `.d.ts` exist in `dist/`.
- **Tree-shaking**: All publishable packages must keep `"sideEffects": false` and `preserveModules: true`. Never introduce top-level side effects.
- **Architectural fitness gates (`pnpm run check:ff`)**:
  - `FF-01`: `core`, `scene`, `layout`, `canvas` must not import UI frameworks (`vue`, `react`, etc.). `core` and `layout` must remain zero-DOM.
  - `FF-02`: `@kaiyangjs/layout` may only use `import type` when referencing `@kaiyangjs/core`.
  - `FF-03`: No domain-specific leaks into core packages.

## Release & Publishing Rules

- **Every pushed `v*` tag publishes directly to `latest`**:
  - `.github/workflows/publish.yml` uses pure **OIDC Trusted Publishing** (`id-token: write`, `--provenance`, no `NPM_TOKEN`).
  - Tag pushes always publish with `--tag latest` (even for prerelease tags such as `v1.0.0-beta.x`) so users and the npm landing page immediately see the tagged version without a separate confirmation or `promote_latest_version` step.
  - `workflow_dispatch` also provides `dry_run` and `promote_latest_version` (OIDC `npm dist-tag add` without 2FA) for maintenance.
- **GitHub Pages trigger rule**:
  - `.github/workflows/deploy-pages.yml` must only trigger on `push.branches: [main]` and `workflow_dispatch`.
  - **Do not** add `tags: ['v*']` to `deploy-pages.yml` — GitHub Pages environment protection rules reject tag deployments and cause a false red CI check on every release.
- **Version bump checklist (before tagging `vX.Y.Z`)**:
  1. Root `package.json` and all 19 workspace `package.json` files (`packages/**/package.json`, `apps/*/package.json`).
  2. Runtime version literals in:
     - `packages/plugins/pathfinder/src/index.ts`
     - `packages/plugins/legend-filter/src/index.ts`
     - `packages/plugins/tactical-plot/src/plugin.ts`
     - `packages/presets/itnet/src/index.ts`
  3. Docs nav tag in `apps/docs/.vitepress/config.ts` (`navTags`).
  4. Bilingual changelogs in `apps/docs/changelog.md` and `apps/docs/en/changelog.md` (add `## vX.Y.Z` section; verified by `pnpm run check:changelog`).
  5. Verify tag matches root `package.json#version` (`publish.yml` enforces this strictly).
- **Verifying npm publishes**:
  - `www.npmjs.com` web pages are aggressively cached by Cloudflare CDN (often lagging several minutes).
  - Always verify live registry state against `registry.npmjs.org` directly:
    ```bash
    curl -s https://registry.npmjs.org/-/package/@kaiyangjs/core/dist-tags
    ```
  - Do not report a publish as failed just because `www.npmjs.com` shows the previous version right after CI succeeds.

## Known Pitfalls

- **zsh history expansion**: When running manual `pnpm` filters in zsh, single-quote negation patterns: `'!@kaiyangjs/testing'` (double quotes cause `zsh: event not found`).
- **Lockfile sync**: Whenever any workspace `package.json` dependency changes, run `pnpm install --lockfile-only` so CI's `pnpm install --frozen-lockfile` passes.
- **npm 2FA / Trusted Publisher web UI**: Never open multiple npm Security Key tabs simultaneously (causes macOS WebAuthn clashes and silently fails to persist changes). Configure one package at a time and re-snapshot to confirm `Successfully added new Trusted Publisher connection.` appears.
- **Pre-commit hooks**: `lefthook` runs `oxfmt --check` and `oxlint --deny-warnings`. If markdown formatting fails on commit, run `npx oxfmt <files>` before retrying.

## Verification Commands

```bash
pnpm run build:packages      # Build all 16 publishable packages + subpath exports
pnpm run check:publish       # Validate package.json fields, exports, README, LICENSE, dist
pnpm run check:treeshaking   # Verify ESM tree-shaking budgets
pnpm run check:ff            # Lint, protocol sync/schema, deps, domain-leak, size, demos
pnpm run typecheck           # Core/headless TS check
pnpm run typecheck:dom       # Canvas, Vue, Playground TS/vue-tsc check
pnpm run test                # Vitest suite (unit, regression, property, SLA)
pnpm run ci:gate             # Full release gate including playground/docs build & E2E
```
