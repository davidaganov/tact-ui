# Changelog

All notable changes to **tact-ui** are documented in this file.

## [Unreleased]

### Added

- **35 new public components (155 total):**
  - **Forms & selection (P0):** `TactForm`, `TactNumberField`, `TactTagsInput`, `TactCheckboxGroup`.
  - **Workspace & input primitives (P1):** `TactAccordion`, `TactCalendar`, `TactContextMenu`, `TactDateField`, `TactEditable`, `TactListbox`, `TactSplitter`, `TactStepper`, `TactTagGroup`, `TactTimeField`, `TactTree`.
  - **Extended controls & pickers (P2):** `TactAutocomplete`, `TactColorField`, `TactColorSwatch`, `TactColorSwatchPicker`, `TactDateRangeField`, `TactHoverCard`, `TactMonthPicker`, `TactNavigationMenu`, `TactTimeRangeField`, `TactToolbar`, `TactYearPicker`.
  - **Media, color, a11y & 2D controls (P3 & utilities):** `TactAspectRatio`, `TactCarousel`, `TactColorArea`, `TactColorSlider`, `TactMenubar`, `TactRating`, `TactSliderArea`, `TactVisuallyHidden`, `TactYearRangePicker`.
- **Installation & usage:** import components from `tact-ui` (or `tact-ui/unprefixed` without the `Tact` prefix), auto-import in Vite/Vue via `tact-ui/resolver` (`unplugin-vue-components` resolver with `prefix` option), or enable auto-imports in Nuxt via the `tact-ui/nuxt` module (`tactUi` config key in `nuxt.config.ts`). All new components are registered across every entry.
- **Provider & platform capabilities:** `TactProvider` supports explicit `dir` (`ltr` / `rtl`) overrides (forwarded to scoped portals) and CSP `nonce` propagation.
- **Playground, examples & developer tooling:**
  - Added **Guides** (Getting Started, Installation, Theming, Forms, SSR & CSP, i18n & RTL, Accessibility, Migration) directly inside the playground.
  - Added **Open in StackBlitz**, **Copy Markdown**, **WAI-ARIA** links, and **Exposed methods / Data attributes / CSS tokens / Keyboard interactions** tables to `Explorer`.
  - Added standalone `examples/vue` and `examples/nuxt` smoke projects, `.github/workflows/pkg-pr-new.yml`, `eslint-plugin-vuejs-accessibility`, `@arethetypeswrong/cli` (`attw`) in `check:pkg`, and browser memory/performance benchmarks (`pnpm bench` / `pnpm bench:compare`).
- **Existing component upgrades:**
  - `TactCheckbox`: `indeterminate` state support.
  - `TactFormField`: automatic association of labels, hints, and error messages with child controls via form context.
  - `TactProgressBar`: determinate progress (`value` and `max`).
  - `TactConfirmDialog`: `critical` (`alertdialog`) mode with safe focus management and outside-dismiss protection.
  - `TactSearchSelect`: multi-select via `v-model:selected-values` and virtualization for large option lists (> 100 items).
  - `TactButton`: toggle button mode via `v-model:pressed`.
  - `TactPillGroup`: multi-select via `v-model:selected-values` and roving arrow-key navigation.
  - `TactDropdown`: checkbox (`menuitemcheckbox`) and radio (`menuitemradio`) items.
  - `TactMonthRangePicker`: cross-year month ranges via `v-model:period`.
  - `TactPinInput`: alphanumeric codes via `alphanumeric`.
  - `TactScrollBlock`: virtualized rendering (`virtualCount`, `virtualRowHeight`) for fixed-height rows, with scroll clamping on container resize and list filtering.
  - `TactDrawer`: mobile height presets (`mobileHeight="half" | "tall"`) applied when opening, plus mobile Safe Area padding on footers.
  - `TactToastContainer` / `useToast`: pauses auto-dismiss timers while focused, resumes the remaining timeout on blur, and restores focus to the trigger when closed.
  - `TactColorPicker`: reuses `TactColorArea` and `TactColorSlider` internally.

### Notes & Limitations

- `TactAutocomplete` relies on native browser `<datalist>` suggestions for lightweight free-form entry and IME safety.
- `TactScrollBlock` virtualization assumes fixed-height rows (`virtualRowHeight`).
- `TactDrawer` `mobileHeight` (`half` / `tall`) selects the sheet height when the drawer opens.

## [1.1.0](https://github.com/davidaganov/tact-ui/compare/v1.0.1...v1.1.0) (2026-12-26)


### Features

* add native theme, mobile primitives, source explorer, and a11y fixes ([e52f7bc](https://github.com/davidaganov/tact-ui/commit/e52f7bc33b7150ca62eda77ff1b31c6f8281b9a8))
* add native theme, mobile primitives, source explorer, and a11y fixes ([5f04255](https://github.com/davidaganov/tact-ui/commit/5f042559ee1c88651e3a5be2769e5f90c9c0dad3))
* native theme, mobile primitives, source explorer, and a11y fixes ([2d7096f](https://github.com/davidaganov/tact-ui/commit/2d7096f85fc4c0de1ec30783df9709e7063a431b))


### Bug Fixes

* **deps:** pin fontsource onest and unbounded to 5.x for minimumReleaseAge ([2295a1d](https://github.com/davidaganov/tact-ui/commit/2295a1d5b15793d63df2677c07c0dfbbaa896d9e))
* restore TactInput focus box, gradient contrast check, and playground samples ([fa0833d](https://github.com/davidaganov/tact-ui/commit/fa0833dc5e298318dadb48fff7d77c1abd096af7))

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
