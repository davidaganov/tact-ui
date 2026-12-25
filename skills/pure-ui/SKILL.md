---
name: pure-ui
description: Use Pure UI either as an installed Vue 3 / Nuxt component library or as a stack-agnostic design-system reference (OKLCH palettes, WCAG 2.2 + APCA contrast, concentric radii, unified 4px control sizing, overlay scrollbars, pointer-aware focus). Activate when building UI with pure-ui or porting its design principles to another project or framework.
---

# Pure UI Agent Skill

Determine which mode applies before writing code:

## Mode 1: Direct Package Consumer (`@davidaganov/pure-ui` is installed in `package.json`)

1. Read `node_modules/@davidaganov/pure-ui/llms.txt` first for the categorized component map.
2. Read `node_modules/@davidaganov/pure-ui/llms-full.txt` for exact prop types, defaults, events, slots, and `ui` part names before writing templates — never guess prop names.
3. Wrap the app root in `<AppKitProvider>` and add `@import "@davidaganov/pure-ui/theme.css";` once, after `@import "tailwindcss";` in the CSS entry.
4. Compose existing `Ui*`, `Base*`, `AppShell`, `FormSection`, `DataToolbar`, and `MetricCard` components instead of hand-rolling raw HTML controls.
5. Customize slots/styles via the `:ui="{ ... }"` prop and semantic tokens (`bg-surface`, `text-fg-700`, `border-border-200`, `bg-primary`), never raw hex values or `!important`.
6. Match `size` props (`xxs | xs | sm | md | lg`) across sibling controls in toolbars and forms so heights align pixel-for-pixel.

## Mode 2: Design-System Reference Only (another stack or project without installing `@davidaganov/pure-ui`)

1. Read `DESIGN_SYSTEM.md` from the `pure-ui` repository for the stack-agnostic mathematical laws.
2. Read `tokens.json` to port any of the 8 presets (`minimal`, `soft`, `sharp`, `glass`, `paper`, `studio`, `terminal`, `bold`), semantic colors, radius scales, or control height tokens to the target stack (React, Svelte, Angular, CSS variables, Tailwind).
3. Enforce these non-negotiable invariants in the target codebase:
   - Unified control heights on a `4px` grid (`xxs / xs / sm / md / lg`), with `xs >= 24px` (WCAG 2.2 SC 2.5.8) and `md >= 32px`.
   - Split control horizontal padding into `inset` (`4px` for embedded swatches/pills/flags) vs `px` (`10–20px` for text).
   - Concentric border radii (`Outer = Inner + Inset`, card radius capped `<= 24px`, `cardPadding >= 0.45 * cardRadius`).
   - Dual contrast in both light and dark modes: WCAG 2.2 AA (`4.5:1` text, `3.0:1` UI surface separation) + APCA (`Lc >= 58`).
   - `focus-visible:` on triggers + suppress pointer `closeAutoFocus` on popups; overlay scrollbars inside `overflow-hidden` cards; `cursor-pointer` / `cursor-grab` / `cursor-not-allowed`.
4. Optionally port `e2e/geometry.spec.ts` (framework-agnostic Playwright DOM check) to catch horizontal overflow, clipped tabs, and misaligned sibling control heights in CI.

## Mode 3: Maintaining `pure-ui` Itself

Follow `AGENTS.md` and verify with `pnpm test`, `pnpm test:ui`, `pnpm test:a11y`, `pnpm test:geometry`, `pnpm check:pkg`, `pnpm check:size`, and `pnpm build:ai`.
