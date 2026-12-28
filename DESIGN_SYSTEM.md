# TactUI — Design System Specification

> Framework-agnostic design contract, mathematical laws, and interaction rules for TactUI. Use this document to port TactUI's visual quality to any stack (React, Vue, Svelte, Angular, native CSS) or as a standing reference contract for AI coding agents.

---

## 1. Unified Control Size Scale (4px Baseline Grid)

All interactive controls sharing a size token (`xxs`, `xs`, `sm`, `md`, `lg`) **must share the exact same pixel height** across the entire system (buttons, icon buttons, inputs, selects, date/time pickers, color pickers, segmented tab strips, dropdown triggers, and badges).

| Size  | `compact` | `normal` | `comfortable` | Typical role                                                               |
| :---- | :-------: | :------: | :-----------: | :------------------------------------------------------------------------- |
| `xxs` |  `20px`   |  `20px`  |    `24px`     | Micro badges, inline chips                                                 |
| `xs`  |  `24px`   |  `28px`  |    `32px`     | Dense toolbar actions, default status badges (WCAG 2.2 SC 2.5.8 `>= 24px`) |
| `sm`  |  `28px`   |  `32px`  |    `36px`     | Toolbar buttons, segmented tabs, compact fields                            |
| `md`  |  `32px`   |  `40px`  |    `48px`     | Default forms, buttons, selects, date pickers (`>= 32px`)                  |
| `lg`  |  `40px`   |  `48px`  |    `56px`     | Prominent actions, hero inputs                                             |

**Invariants:**

- Strict monotonicity: `xxs < xs < sm < md < lg`.
- Cross-component parity: `button-height-{sm|md|lg} === input-height-{sm|md|lg} === control-h-{sm|md|lg}`.
- All control heights, card paddings, cell paddings, and gaps sit on the `4px` grid.

---

## 2. Spacing & Proximity (Gestalt Rhythm)

| Density       | `card-padding` | `card-padding-wide` | `cell-padding` | `gap`  |
| :------------ | :------------: | :-----------------: | :------------: | :----: |
| `compact`     |     `12px`     |       `16px`        |     `8px`      | `8px`  |
| `normal`      |     `16px`     |       `24px`        |     `12px`     | `12px` |
| `comfortable` |     `24px`     |       `32px`        |     `16px`     | `16px` |

**Invariants:**

- Outer container padding is always tighter-proof: `card-padding >= gap`, `card-padding >= cell-padding`, and `card-padding-wide > card-padding`.
- **Content-type horizontal padding split:**
  - `--ui-control-px-{sm|md|lg}` (`10..20px`) for soft text edges.
  - `--ui-control-inset-{sm|md|lg}` (`2`/`2`/`4px` in `compact`, `2`/`4`/`4px` in `normal`, `4`/`4`/`6px` in `comfortable`) for solid embedded shapes (color swatches, flags, active tab pills), ensuring `left === top === bottom`.
  - Embedded shape sizing derives from parent height (`h-full aspect-square` inside `p-(--ui-control-inset-*)`), leaving `>= 16px` inner height.

---

## 3. Shape & Concentric Border Radius (Apple HIG / Material 3)

Radius tokens follow an explicit monotonic scale with a **container cap** (`<= 24px` for cards and dialogs even in `full` mode — pill `9999px` is reserved for single-line controls, fields, and badges):

| Mode   | `xs` | `sm` | `md` | `lg` | `xl` (Card/Dialog) | `2xl` | Controls / Fields |
| :----- | :--: | :--: | :--: | :--: | :----------------: | :---: | :---------------: |
| `none` | `0`  | `0`  | `0`  | `0`  |        `0`         |  `0`  |       `0px`       |
| `sm`   | `2`  | `3`  | `4`  | `6`  |        `8`         | `10`  |       `4px`       |
| `md`   | `4`  | `6`  | `8`  | `10` |        `12`        | `16`  |       `8px`       |
| `lg`   | `4`  | `8`  | `12` | `14` |        `16`        | `20`  |      `12px`       |
| `xl`   | `4`  | `10` | `14` | `18` |        `22`        | `26`  |      `14px`       |
| `full` | `4`  | `10` | `14` | `18` |        `24`        | `28`  |     `9999px`      |

**Mathematical Laws:**

1. **Concentricity:** $\text{Outer Radius} = \text{Inner Radius} + \text{Inset}$ (derived inside-out for segmented controls: `min(inner * 9999, inner + inset)` so `0px` stays `0px` and rounded shells never collapse inner pills).
2. **No Nested Collapse:** When `outerRadius >= 6px`, `outerRadius - inset >= 3px`.
3. **Corner Safe Area (Anti-Intrusion):** A rounded corner intrudes by $R(1 - 1/\sqrt{2}) \approx 0.293 R$. Keep `cardPadding >= 0.45 * cardRadius` so text corners never touch corner arcs.
4. **Tier Proportionality:** Macro containers (`card`, `dialog`) `>=` medium controls (`button`, `input`) `>` micro non-pill badges.

---

## 4. Color System (OKLCH, WCAG 2.2, APCA)

- **Perceptual OKLCH ramps:** Every role (`primary`, `secondary`, `success`, `warning`, `danger`, `info`, custom roles) generates an 11-step scale (`50..950`) in OKLCH with fixed lightness stops (`0.975` down to `0.205`).
- **Auto Dark-Mode Primary (`autoDarkTone`):** If a brand `primary` is too dark against dark surfaces (`< 3.2:1`) or fails perceptual text contrast, lightness is gently lifted in OKLCH while preserving hue and chroma.
- **Dual Contrast Contract (Light & Dark):**
  - **WCAG 2.2 AA Text:** `>= 4.5:1` for text on solid fills and soft tints.
  - **WCAG 2.2 SC 1.4.11 Non-Text:** `>= 3.0:1` separation between solid controls and card surfaces.
  - **APCA (WCAG 3 Draft):** `Lc >= 58` perceptual lightness contrast on solid buttons/badges.
  - **Semantic Distinctness:** `success`, `warning`, `danger`, and `info` maintain visual separation (`Δ >= 90`) in both light and dark modes.

---

## 5. Typography

- Recommended base body size: `12px–18px` (`14px` default).
- Line height: `1.35–1.85` (`1.5` default, aligned with WCAG 2.2 SC 1.4.8).
- Heading/body weight separation: `>= 100` weight steps (default `700` vs `400`).
- Letter spacing: within `-0.05em..0.08em`.
- Use `tabular-nums` for KPIs, tables, prices, and timers.

---

## 6. Interaction, Focus, Cursors & Scrollbars

- **Cursors:**
  - Interactive click targets (`button`, `[role="tab"]`, `[role="option"]`, `[role="menuitem"]`) -> `cursor: pointer`.
  - Draggable thumbs (range sliders, color pickers) -> `cursor: grab` / `active:cursor-grabbing`.
  - Disabled interactive controls -> `cursor: not-allowed` (do not swallow with `pointer-events-none` when visual feedback is needed).
- **Focus Modality:**
  - Use `focus-visible:` (not `focus:`) on buttons and popup triggers.
  - Suppress programmatic `closeAutoFocus` when a popover/select/dropdown is dismissed via pointer (`pointerdown`), while preserving focus return on keyboard dismissal (`Escape`, `Enter`, `Tab`, arrows).
- **Overlay Layers:**
  - Every popup and modal takes its `z-index` from the `--ui-z-*` tokens, in this order: `drawer` < `modal` < `preview` < `dropdown` = `popover` < `toast` < `tooltip`.
  - A modal opened from another one is above it, whatever their kinds. The token is only its lowest level: a drawer opened from a dialog gets the next `z-index` after that dialog.
  - Popups open from inside modals, so they always sit above every modal layer. Clicking a toast never dismisses the modal below it.
- **Overlay Scrollbars:**
  - Scrollable cards/panels use overlay scrollbars (`position: absolute`, `6px` thumb, `hover`/`scroll` visibility, corner padding) inside `overflow-hidden` shells so content never shifts horizontally and rounded corners are never clipped.
- **Tab Strips:** Tabs that do not fit scroll horizontally inside their strip, without a scrollbar, and the selected one stays in view. A strip never widens the page, and its labels never overlap.
- **Reduced Motion:** Honor `prefers-reduced-motion: reduce` by collapsing durations to `0.01ms` and disabling hover/press transforms.

---

## 7. Styling Discipline (Do / Don't)

| Property            | Do                                                                               | Don't                                                                    |
| :------------------ | :------------------------------------------------------------------------------- | :----------------------------------------------------------------------- |
| Colors              | Semantic tokens (`bg-surface`, `text-fg-700`, `border-border-200`, `bg-primary`) | Raw hex (`#fff`, `#e5e7eb`) or Tailwind grays (`bg-gray-100`)            |
| Control heights     | Shared size props (`size="sm"` / `md` / `lg`) or `--ui-control-h-*`              | Arbitrary `h-9`, `h-[34px]`, or mismatched sibling sizes                 |
| Radii               | `--ui-radius-*`, `--ui-card-radius`, `--ui-input-radius`, concentric formulas    | Hardcoded `rounded-xl` on small badges or `px-0` on hoverable table rows |
| Component overrides | Structured `ui` parts prop (`:ui="{ root: '...', trigger: '...' }"`)             | `!important` overrides or reaching into internal DOM                     |
