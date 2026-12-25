# Changelog

All notable changes to **tact-ui** are documented in this file.

## [1.0.1] - 2026-12-26

### Added

- **16 new components (115 total):** `TactModal`, `TactPopover`, `TactKbd`, `TactDivider`, `TactCopyButton`, `TactMultiSelectPopover`, `TactMonthRangePicker`, `TactProse`, `TactThemeConfigurator`, `TactContainer`, `TactActionSheet`, `TactMobileTabBar`, `TactTopNav`, `TactChatComposer`, `TactChatMessage`, `TactChatThinkingIndicator`.
- **Optional unprefixed entry (`tact-ui/unprefixed`):** import components without the `Tact` prefix, and configure custom prefixes (including `""`) in `tact-ui/nuxt`.
- **Component upgrades:** `--ui-surface-hover` / `bg-surface-hover` token, `TactInput` floating/hidden label positions & clearable support, `TactTabStrip` variants (`pill`, `segmented`, `underline`, `subtle`), `TactDrawer` size presets & `#header-actions`, `TactSelect` variants & config width, `TactCheckbox` label/description, `TactTextarea` `autoResize`, `TactTooltip` `#content` slot, `TactToastItem` variants (`solid`, `surface`, `soft`).

### Changed

- **Unified `Tact*` naming:** renamed all components to `Tact*` (`TactProvider`, `TactButton`, `TactDrawer`, etc.).

### Fixed

- **`TactScrollBlock`:** scrolls again inside flex and grid layouts.
- **`tact-ui/nuxt`:** components can be imported from `#components`, the `tactUi` options in `nuxt.config.ts` are read, a component of the app wins over a library component with the same name, and a `Lazy` component loads only itself instead of the whole library.
- **`TactDrawer`:** slides out of the screen completely when it closes.
- **`TactTabStrip`:** the selected tab is readable in server-rendered HTML, before JavaScript loads.
- **Dialogs, drawers, action sheets, and the command palette:** the one opened last is always on top via `useModalLayer`.
- **Release CI:** runs Playwright browser tests before publishing.

## [1.0.0] - 2026-12-25

### Added

- **99 Vue 3 & Nuxt components:** `Ui*` primitives, `Base*` compositions, `TactAppShell` & `TactSplitLayout`, blocks (`TactMetricCard`, `TactDataToolbar`, `TactFormSection`, `TactSettingsRow`, `TactAuthForm`, `TactHeroSection`, `TactPricingCard`), and skeletons.
- **OKLCH theme engine:** 8 presets (`minimal`, `soft`, `sharp`, `glass`, `bold`, `paper`, `studio`, `terminal`), 5 neutral palettes, 3 densities, 6 concentric radius scales, 3 elevations, and custom named colors.
- **Nuxt 3/4 module (`tact-ui/nuxt`):** automatic component & composable registration and SSR-safe toast plugin.
- **11 built-in locales:** `da`, `de`, `en`, `es`, `fi`, `fr`, `lv`, `no`, `ru`, `sv`, `tr`.
- **Design-system & browser verification:** WCAG 2.2 AA + APCA contrast audit, 4 px control grid, concentric radii checks, axe-core accessibility suite, and Playwright browser geometry/interaction tests.
- **AI-native package docs:** `llms.txt`, `llms-full.txt`, `tokens.json`, `DESIGN_SYSTEM.md`, and `skills/tact-ui/SKILL.md`.
