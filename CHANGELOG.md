# Changelog

All notable changes to **tact-ui** are documented in this file.

## [1.4.1](https://github.com/davidaganov/tact-ui/compare/v1.4.0...v1.4.1) (2026-12-31)


### Bug Fixes

* upgrade Liquid Glass optics, refraction engine, and range/tab transitions
* bring full theme support (`ui-panel`, overlay panels, radii, shadows, control heights) across all 19 optional addons and all 9 chart components
* make chart tooltips, line smoothing, outlines, legend icons, symbols, grid lines, and motion react to active theme presets
* unify instant motion handling (`@container style(--ui-dur: 0ms)`) and fix `TactCommandPalette` Escape close animation
* polish Theme Studio responsive layout, standalone Figma page, cross-page theme sync, custom scrollbars, `TactSplitter`, `TactKbd`, `TactUploadDropzone`, and `TactPdfViewer` loader alignment
* remove `luxury` and `bold` presets and redundant components (`TactCommandPaletteTrigger`, `TactThemeConfigurator`, `TactDetailSection`, `TactResizeHandle`)

## [1.4.0](https://github.com/davidaganov/tact-ui/compare/v1.3.0...v1.4.0) (2026-12-30)


### Features

* add isolated optional addons architecture with zero-byte unused bundle guarantee and 10 new addons (`markdown`, `flow`, `media`, `tour`, `pdf`, `qr`, `gantt`, `diagrams`, `3d`, `confetti`) ([88faafa](https://github.com/davidaganov/tact-ui/commit/88faafa2e171d88c21fe4aace976b67a06438c0a))

## [1.3.0](https://github.com/davidaganov/tact-ui/compare/v1.2.5...v1.3.0) (2026-12-29)


### Features

* expand component variants, interactive-state matrix, and refresh soft accent ([#31](https://github.com/davidaganov/tact-ui/issues/31)) ([dd6c650](https://github.com/davidaganov/tact-ui/commit/dd6c6501d0825c8d99f066f09c10cf4966c564d8))

## [1.2.5](https://github.com/davidaganov/tact-ui/compare/v1.2.4...v1.2.5) (2026-12-28)


### Bug Fixes

* refine brand themes, remove web3 preset, and polish controls ([#30](https://github.com/davidaganov/tact-ui/issues/30)) ([6c21ff2](https://github.com/davidaganov/tact-ui/commit/6c21ff21bfcb0a63d3d8b3ceff2ee9116a64ef8a))
* repair dragging by touch and closing popups on iPhones ([#28](https://github.com/davidaganov/tact-ui/issues/28)) ([bd56409](https://github.com/davidaganov/tact-ui/commit/bd56409ecc2e893b7afe8f3a27cdae4968adc48a))

## [1.2.4](https://github.com/davidaganov/tact-ui/compare/v1.2.3...v1.2.4) (2026-12-28)


### Bug Fixes

* correct the addons of 1.2 ([#25](https://github.com/davidaganov/tact-ui/issues/25)) ([af7b88c](https://github.com/davidaganov/tact-ui/commit/af7b88c58d1e9cbb21b55cc14c14d72ebea685f6))
* correct the core components of 1.2 ([#26](https://github.com/davidaganov/tact-ui/issues/26)) ([cb6bbd3](https://github.com/davidaganov/tact-ui/commit/cb6bbd3d4008567af07db5d924a45b956135622b))

## [1.2.3](https://github.com/davidaganov/tact-ui/compare/v1.2.2...v1.2.3) (2026-12-28)


### Features

* localize addons, export theme catalog, and fix dark code block ([#21](https://github.com/davidaganov/tact-ui/issues/21)) ([dc3defc](https://github.com/davidaganov/tact-ui/commit/dc3defcc1253a7047067664ee9fe8ea51499bcdc))

## [1.2.2](https://github.com/davidaganov/tact-ui/compare/v1.2.1...v1.2.2) (2026-12-27)


### Bug Fixes

* use absolute URLs in README and include README in package files ([#19](https://github.com/davidaganov/tact-ui/issues/19)) ([5e51a18](https://github.com/davidaganov/tact-ui/commit/5e51a18876add238f89ec0488d28b367a2d9a4f9))

## [1.2.1](https://github.com/davidaganov/tact-ui/compare/v1.2.0...v1.2.1) (2026-12-27)


### Bug Fixes

* link Figma Community plugin, update docs and assets ([#17](https://github.com/davidaganov/tact-ui/issues/17)) ([34dcced](https://github.com/davidaganov/tact-ui/commit/34dcced8af1118c7b73edf33b52422bff1cb4057))

## [1.2.0](https://github.com/davidaganov/tact-ui/compare/v1.1.1...v1.2.0) (2026-12-27)


### Features

* add optional addons, Theme Studio, and Figma export ([7d824cf](https://github.com/davidaganov/tact-ui/commit/7d824cfb18f4da7cc10f90ae8c7c0b1d189a51a0))
* add optional addons, Theme Studio, and Figma export ([773d882](https://github.com/davidaganov/tact-ui/commit/773d882ae6fd31bafc4110e9c41d57d355182f43))
* release 1.2.0 — optional addons, Theme Studio, and Figma export ([cd18b8c](https://github.com/davidaganov/tact-ui/commit/cd18b8cfa471d212cd5d10af6631f2df420d47e5))


### Bug Fixes

* **dropdown:** tell screen readers which items are checked ([4c79c54](https://github.com/davidaganov/tact-ui/commit/4c79c54b0bbcedb143a68e74ae851cae9f425753))
* increase catalog mount timeout in E2E accessibility checks ([52aca20](https://github.com/davidaganov/tact-ui/commit/52aca20fe36024bfc8113f17bfde60997e6e07b1))
* **nuxt:** auto-import runThemeTransition ([1d0f4c8](https://github.com/davidaganov/tact-ui/commit/1d0f4c83476e63ee0464b046a61aa1eb98bac673))
* resolve browser a11y contrast, layout width, and E2E checks ([bf27984](https://github.com/davidaganov/tact-ui/commit/bf279844d71b076e440bc4e975f556b0b7b96f37))
* resolve merge conflicts, update docs, and align tests ([9e717f0](https://github.com/davidaganov/tact-ui/commit/9e717f039e6d70112c4a43142540c6b32c1b6d97))
* scroll tabs that do not fit and announce checked menu items ([b8c2034](https://github.com/davidaganov/tact-ui/commit/b8c20343f13357a1ac81327a4cf0c2caf99829ab))
* **tab-strip:** scroll tabs that do not fit ([5f098a7](https://github.com/davidaganov/tact-ui/commit/5f098a7e329847c660868f2fc96d1c83a4cec360))
* wrap TactSchemaForm preview action buttons on narrow viewports ([52d7fe4](https://github.com/davidaganov/tact-ui/commit/52d7fe421f5d225a0cbd3f8abd8542b31882f7c4))


### Removed

* `TactLocaleButton`: use a `TactButton` that opens `TactOptionPickerDialog`.
* `TactLocaleFlag`: the library has no pictures of flags any more, use your own.
* the `paper` preset: `{ preset: "minimal", accent: "#a3583c", neutral: "stone", radius: "sm", density: "comfortable", elevation: "flat", typography: { preset: "editorial" }, motion: { preset: "smooth" }, background: { style: "noise" } }` looks almost the same.

## [1.1.1](https://github.com/davidaganov/tact-ui/compare/v1.1.0...v1.1.1) (2026-12-26)


### Bug Fixes

* correct the components of 1.1.0, unknown presets and integration.css ([#10](https://github.com/davidaganov/tact-ui/issues/10)) ([38edc61](https://github.com/davidaganov/tact-ui/commit/38edc61572960edf16b96be977d531a541d6a30a))

## [1.1.0](https://github.com/davidaganov/tact-ui/compare/v1.0.1...v1.1.0) (2026-12-26)


### Features

* add native theme, mobile primitives, source explorer, and a11y fixes ([e52f7bc](https://github.com/davidaganov/tact-ui/commit/e52f7bc33b7150ca62eda77ff1b31c6f8281b9a8))
* add native theme, mobile primitives, source explorer, and a11y fixes ([5f04255](https://github.com/davidaganov/tact-ui/commit/5f042559ee1c88651e3a5be2769e5f90c9c0dad3))
* native theme, mobile primitives, source explorer, and a11y fixes ([2d7096f](https://github.com/davidaganov/tact-ui/commit/2d7096f85fc4c0de1ec30783df9709e7063a431b))


### Bug Fixes

* **deps:** pin fontsource onest and unbounded to 5.x for minimumReleaseAge ([2295a1d](https://github.com/davidaganov/tact-ui/commit/2295a1d5b15793d63df2677c07c0dfbbaa896d9e))
* restore TactInput focus box, gradient contrast check, and playground samples ([fa0833d](https://github.com/davidaganov/tact-ui/commit/fa0833dc5e298318dadb48fff7d77c1abd096af7))

### Removed

* `TactSettingsRow`: use `TactListItem` with the `#trailing` slot.
* `TactFilterBar` and `TactSplitLayout`: they only arranged their slots, use a flex row and a two-column grid.
* the `sharp` preset: `{ preset: "minimal", accent: "#0369a1", neutral: "slate", radius: "sm", density: "compact", elevation: "flat", typography: { preset: "clean" } }` looks almost the same.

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
