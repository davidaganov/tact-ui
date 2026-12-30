---
name: tact-ui
description: Use TactUI to ship Vue 3 / Nuxt UI faster without spending tokens or time styling headless primitives from scratch, or as a stack-agnostic design-system reference (pre-aligned heights, radii, spacing, contrast, and focus rules). Activate when building UI with tact-ui or porting its design principles to another project or framework.
---

# TactUI Agent Skill

Determine which mode applies before writing code:

## Mode 1: Direct Package Consumer (`tact-ui` is installed in `package.json`)

1. Read `node_modules/tact-ui/llms.txt` first for the categorized component map.
2. Read `node_modules/tact-ui/llms-full.txt` for exact prop types, defaults, events, slots, and `ui` part names before writing templates — never guess prop names.
3. Wrap the app root in `<TactProvider>` and add `@import "tact-ui/theme.css";` once, after `@import "tailwindcss";` in the CSS entry.
4. Compose the existing `Tact*` components (`TactButton`, `TactInput`, `TactListItem`, `TactModal`, `TactAppShell`, `TactFormSection`, `TactDataToolbar`, `TactMetricCard`, …) instead of hand-rolling raw HTML controls.
5. Customize slots/styles via the `:ui="{ ... }"` prop and semantic tokens (`bg-surface`, `text-fg-700`, `border-border-200`, `bg-primary`), never raw hex values or `!important`.
6. Match `size` props (`xxs | xs | sm | md | lg`) across sibling controls in toolbars and forms so heights align pixel-for-pixel.
7. Add `@import "tact-ui/<addon>/style.css";` after the theme for each addon used. Import optional heavy integrations from their dedicated subpaths (`tact-ui/charts`, `tact-ui/code`, `tact-ui/editor`, `tact-ui/table`, `tact-ui/forms`, `tact-ui/kanban`, `tact-ui/maps`, `tact-ui/motion`, `tact-ui/dates-adv`, `tact-ui/markdown`) and use `tact-ui/resolver` for Vite auto-imports without Nuxt. `TactMap` needs `:worker-url` from `import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url"`.

## Mode 2: Design-System Reference Only (another stack or project without installing `tact-ui`)

1. Read `DESIGN_SYSTEM.md` from the `tact-ui` repository for the stack-agnostic mathematical laws.
2. Read `tokens.json` to port any of the 11 presets (`minimal`, `soft`, `glass`, `bold`, `studio`, `terminal`, `native`, `neuroslop`, `win95`, `luxury`, `cockpit`), semantic colors, radius scales, or control height tokens to the target stack (React, Svelte, Angular, CSS variables, Tailwind).
3. Enforce these non-negotiable invariants in the target codebase:
   - Unified control heights on a `4px` grid (`xxs / xs / sm / md / lg`), with `xs >= 24px` (WCAG 2.2 SC 2.5.8) and `md >= 32px`.
   - Split control horizontal padding into `inset` (`2–6px` by density, for embedded swatches/pills/flags) vs `px` (`10–20px` for text).
   - Concentric border radii (`Outer = Inner + Inset`, card radius capped `<= 24px`, `cardPadding >= 0.45 * cardRadius`).
   - Dual contrast in both light and dark modes: WCAG 2.2 AA (`4.5:1` text, `3.0:1` UI surface separation) + APCA (`Lc >= 58`).
   - `focus-visible:` on triggers + suppress pointer `closeAutoFocus` on popups; overlay scrollbars inside `overflow-hidden` cards; `cursor-pointer` / `cursor-grab` / `cursor-not-allowed`.
4. Optionally port `e2e/geometry.spec.ts` (framework-agnostic Playwright DOM check) to catch horizontal overflow, clipped tabs, and misaligned sibling control heights in CI.

## Mode 3: Maintaining `tact-ui` Itself

Follow `AGENTS.md` and run `pnpm check:ci` (mirrors the full CI suite: types, lint, format, unit/a11y/design-system tests, builds, generated docs freshness, `check:pkg`, `check:size`, and Playwright browser tests).
