# AGENTS.md — TactUI Repository Guide

Instructions for AI coding agents working inside the `tact-ui` repository.

## Architecture

- `src/components/ui/` — core primitives (Reka UI + Tailwind CSS v4 + CVA).
- `src/components/base/` — composite patterns (dialogs, drawers, filters, sidebars, media, command palette, toasts).
- `src/components/blocks/` & `src/components/layouts/` — higher-level UI blocks and page shells.
- `src/charts/`, `src/code/`, `src/editor/`, `src/table/`, `src/forms/`, `src/kanban/`, `src/maps/`, `src/motion/`, `src/dates-adv/` — optional tree-shakeable addon entrypoints with optional peer dependencies.
- `src/resolver/` — `unplugin-vue-components` resolver for Vite auto-imports (`tact-ui/resolver`).
- `figma/` — TactUI Kit Figma plugin (`main.ts`, `ui.html`, `icons.ts`, `recipes.ts`, `schema.ts`).
- `src/lib/theme.ts` & `src/lib/design.ts` — OKLCH palette generator, `radiusScales`, density scales (`--ui-control-h-*`, `--ui-control-inset-*`, `--ui-control-px-*`), `autoDarkTone`, and CSS token emitters.
- `src/lib/themeAudit.ts` — live design-system contract checker (WCAG 2.2, APCA, concentricity, Safe Area, 4px spacing grid, typography, surfaces).
- `src/lib/focusModality.ts` — global pointer/keyboard modality tracker (`preventPointerCloseAutoFocus`).
- `playground/` — interactive workbench and component explorer.

## Mandatory Design & Code Rules

1. Follow [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md) strictly — every invariant there is enforced by tests.
2. Never hardcode colors (`#...`, `bg-white`, `bg-gray-*`) or arbitrary control heights (`h-9`, `size-9`) in components; use CSS tokens (`--ui-control-h-*`, `--ui-control-inset-*`, `--ui-control-px-*`, `--ui-surface`, `--ui-fg-*`, `--ui-border-*`). For text use `text-fg-500` or darker and the ink tokens (`text-danger-ink`, `text-success-ink`): `fg-300`, `fg-400` and `text-danger` are too light for it and are meant for icons and borders.
3. Every icon-only button or trigger must have an accessible name (`aria-label` or `title`).
4. Every Reka UI popup (`Select`, `Popover`, `DropdownMenu`, `DatePicker`) must wire `@close-auto-focus="preventPointerCloseAutoFocus"`, use `focus-visible:` on its trigger and call `initFocusModality()` when it opens. Without the call a tap outside does not close it on an iPhone. `useModalLayer` calls it for modals.
5. Everything one can type in needs `ios-field-text` next to its text size. Without it Safari on iPhone zooms the page whenever the field gets focus.
6. Every modal surface (dialog, drawer, palette) calls `useModalLayer(open)`, binds the returned style to its overlay and panel, and marks the panel with `data-ui-modal`. Without it, a modal opened from another one can end up below it.
7. Keep `src/` components framework-clean and domain-agnostic (zero product branding).

## Verification Suite

Run the relevant checks after changes (and all of them before a release):

- `pnpm check:ci` — full local mirror of GitHub Actions CI (`scripts/verify-ci.mjs`; `pre-push` runs `--fast` diff-aware mode)
- `pnpm test` — full unit & component test suite (Vitest + happy-dom)
- `pnpm test:changed` — diff-aware unit tests via Vitest import graph (`--changed`) + `test:ui` & `test:a11y` (falls back to full `pnpm test` when shared core files change)
- `pnpm test:ui` — 308-case design-system contract matrix (all 11 presets × radii × densities × neutrals × elevations must score 100/100)
- `pnpm test:a11y` — WAI-ARIA / WCAG 2.2 accessibility suite (`axe-core`)
- `pnpm test:geometry` — real Chromium Playwright checks: layout across presets (light, dark, mobile), overlay, focus, keyboard, touch, axe, contrast, Theme Studio, Figma export, and fast interactive-state matrix (`e2e/stateMatrix.spec.ts`: all 20 themes × light/dark × default/`:hover`/`:active`/`:focus-visible`/WAI-ARIA)
- `pnpm test:matrix` — manual full 100% Playwright matrix (`e2e/fullMatrix.spec.ts` via `playwright.matrix.config.ts`): all catalog components × all 20 themes × light/dark × default/`:hover`/`:active`/`:focus-visible`. Filter by theme or scheme with `TACT_THEME` (single or comma-separated IDs from `uiThemeCatalog`) and `TACT_SCHEME` (`light` | `dark`), e.g. `$env:TACT_THEME="claude"; $env:TACT_SCHEME="dark"; pnpm test:matrix` (also works with `e2e/stateMatrix.spec.ts`)
- `pnpm check:pkg` — package verification (`scripts/check-pkg.mjs`: `publint`, Nuxt component files, `resolver`, tarball unpack, source maps, `attw`)
- `pnpm check:size` — `size-limit` bundle budget verification
- `pnpm build:playground` — production build of the playground
- `pnpm build:ai` — regenerate `llms.txt`, `llms-full.txt`, and `tokens.json` after changing components or tokens
- `pnpm type-check` and `pnpm lint` — TypeScript (`vue-tsc` + `tsc -p figma`) and ESLint validation

CI (`.github/workflows/ci.yml`) runs them on every pull request and also fails when the generated docs are not committed.
