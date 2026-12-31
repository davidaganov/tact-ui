# Changelog

All notable changes to **tact-ui** are documented in this file.

## [2.0.0](https://github.com/davidaganov/tact-ui/compare/v1.4.1...v2.0.0) (2026-12-31)


### ⚠ BREAKING CHANGES

* rename components to Tact*, add 16 components, unprefixed entry, and input/theme upgrades
* rename the package to tact-ui
* import from `@davidaganov/pure-ui` instead of `pure-ui`. Storage keys, CSS tokens and component names stay the same.

### Features

* add native theme, mobile primitives, source explorer, and a11y fixes ([e52f7bc](https://github.com/davidaganov/tact-ui/commit/e52f7bc33b7150ca62eda77ff1b31c6f8281b9a8))
* add native theme, mobile primitives, source explorer, and a11y fixes ([5f04255](https://github.com/davidaganov/tact-ui/commit/5f042559ee1c88651e3a5be2769e5f90c9c0dad3))
* add Nuxt module, changelog, and automated npm release workflow ([c5e1801](https://github.com/davidaganov/tact-ui/commit/c5e18011f932fd6cb0ba69989fb290e86a0e7ffa))
* add optional addons, Theme Studio, and Figma export ([7d824cf](https://github.com/davidaganov/tact-ui/commit/7d824cfb18f4da7cc10f90ae8c7c0b1d189a51a0))
* add optional addons, Theme Studio, and Figma export ([773d882](https://github.com/davidaganov/tact-ui/commit/773d882ae6fd31bafc4110e9c41d57d355182f43))
* add theme engine, design system audit, AI docs, and redesigned playground ([8af0c3d](https://github.com/davidaganov/tact-ui/commit/8af0c3dadcf3952a45572fb10a973bdd6cdb6d09))
* expand component variants, interactive-state matrix, and refresh soft accent ([#31](https://github.com/davidaganov/tact-ui/issues/31)) ([dd6c650](https://github.com/davidaganov/tact-ui/commit/dd6c6501d0825c8d99f066f09c10cf4966c564d8))
* initial pure-ui component library ([c682e7f](https://github.com/davidaganov/tact-ui/commit/c682e7f9507342c22a21f3a04f4c744e599cd0a0))
* isolated optional addons architecture & 10 new addons (v1.4.0) ([#34](https://github.com/davidaganov/tact-ui/issues/34)) ([03eded0](https://github.com/davidaganov/tact-ui/commit/03eded0c94291abb16785cfabc8504be3e8ca7f7))
* localize addons, export theme catalog, and fix dark code block ([#21](https://github.com/davidaganov/tact-ui/issues/21)) ([dc3defc](https://github.com/davidaganov/tact-ui/commit/dc3defcc1253a7047067664ee9fe8ea51499bcdc))
* native theme, mobile primitives, source explorer, and a11y fixes ([2d7096f](https://github.com/davidaganov/tact-ui/commit/2d7096f85fc4c0de1ec30783df9709e7063a431b))
* **pin-input:** accept a code suggested from an SMS ([b9b6a4a](https://github.com/davidaganov/tact-ui/commit/b9b6a4a746ae50ccfe155f884359f2a703c0413a))
* **playground:** add GitHub repository link button to header ([be60ca1](https://github.com/davidaganov/tact-ui/commit/be60ca1a7a0f0998af95dc5b75ef2fe34acc726c))
* polish playground header, sandbox demos, animation replay, and polyglot-keeper i18n ([8550774](https://github.com/davidaganov/tact-ui/commit/85507740080d0b9f79b039d074c6645bc3b9f3dd))
* release 1.2.0 — optional addons, Theme Studio, and Figma export ([cd18b8c](https://github.com/davidaganov/tact-ui/commit/cd18b8cfa471d212cd5d10af6631f2df420d47e5))
* rename components to Tact*, add 16 components, unprefixed entry, and input/theme upgrades ([7d23293](https://github.com/davidaganov/tact-ui/commit/7d23293b69a01795c98c90fbe56ac8b08121b9b4))


### Bug Fixes

* **a11y:** interrupt screen readers only for errors ([1a7fcdb](https://github.com/davidaganov/tact-ui/commit/1a7fcdbd584002c79e6249b43d5f0b5c21291c98))
* **a11y:** keyboard access, hidden content and accessible names ([5d3f4c6](https://github.com/davidaganov/tact-ui/commit/5d3f4c6926180462fe62d6c963e547db58c7c5ef))
* **avatar:** keep the current image until the source changes ([ba4bcc2](https://github.com/davidaganov/tact-ui/commit/ba4bcc2c18128c56d0e15773c78da12ca231efc8))
* **button:** re-render slot content when the parent updates it ([8f56837](https://github.com/davidaganov/tact-ui/commit/8f56837efe5e57a78497125952ff0e49a2e1d22b))
* **contrast:** make small text readable in every preset ([b3d2ae3](https://github.com/davidaganov/tact-ui/commit/b3d2ae369dc9a38c2bf6c8d2c3b91714404742e4))
* correct the addons of 1.2 ([#25](https://github.com/davidaganov/tact-ui/issues/25)) ([af7b88c](https://github.com/davidaganov/tact-ui/commit/af7b88c58d1e9cbb21b55cc14c14d72ebea685f6))
* correct the components of 1.1.0, unknown presets and integration.css ([#10](https://github.com/davidaganov/tact-ui/issues/10)) ([38edc61](https://github.com/davidaganov/tact-ui/commit/38edc61572960edf16b96be977d531a541d6a30a))
* correct the core components of 1.2 ([#26](https://github.com/davidaganov/tact-ui/issues/26)) ([cb6bbd3](https://github.com/davidaganov/tact-ui/commit/cb6bbd3d4008567af07db5d924a45b956135622b))
* **date-range:** start the calendar from today ([b073b3c](https://github.com/davidaganov/tact-ui/commit/b073b3c2677cbe50304d5d935942291745ed3172))
* **deps:** pin fontsource onest and unbounded to 5.x for minimumReleaseAge ([2295a1d](https://github.com/davidaganov/tact-ui/commit/2295a1d5b15793d63df2677c07c0dfbbaa896d9e))
* **dialogs:** describe dialogs, let the parent close a drawer ([eff1942](https://github.com/davidaganov/tact-ui/commit/eff1942a9c04398f1b15d0bfaffa9ffbe8e8a34e))
* **dialog:** stay open when a click only closes a popup ([ec788eb](https://github.com/davidaganov/tact-ui/commit/ec788ebc3624cdec508a289327d0003de94006e6))
* **drawer:** slide out of the screen completely ([ffe6280](https://github.com/davidaganov/tact-ui/commit/ffe628041f1734b0a2f7ae20892fad885281aca1))
* **dropdown:** let the page scroll under an open menu ([bde3405](https://github.com/davidaganov/tact-ui/commit/bde34053c82682576de9d587cb62ad2c08167f5e))
* **dropdown:** tell screen readers which items are checked ([4c79c54](https://github.com/davidaganov/tact-ui/commit/4c79c54b0bbcedb143a68e74ae851cae9f425753))
* **fields:** keep an iPhone from zooming into a focused field ([367cb45](https://github.com/davidaganov/tact-ui/commit/367cb45c001937190ffee818f43f8f69d09ee963))
* **fields:** keep focus when an error appears and announce it ([e4672a0](https://github.com/davidaganov/tact-ui/commit/e4672a017201484afbd29d37bd62220ec82ca39c))
* **filters:** count, reset and search the way users expect ([272de5b](https://github.com/davidaganov/tact-ui/commit/272de5be2d8a7c0f3fbe7e9d8893ed6796a9422d))
* **hooks:** keep unstaged changes out of commits, let release tags through ([41d5d3f](https://github.com/davidaganov/tact-ui/commit/41d5d3fc137e559a41a11db098efdafa77c38e63))
* **hooks:** store the hooks as executable ([c3620ec](https://github.com/davidaganov/tact-ui/commit/c3620ec9e6bf2a8734bb49706d981d396cc5519b))
* **i18n:** translate the labels that were hardcoded in English ([8be1eae](https://github.com/davidaganov/tact-ui/commit/8be1eaedab2a30fb42f13ad9f6fac6b70a0e2b74))
* **images:** select by clicking the picture and keep removals ([125d2d9](https://github.com/davidaganov/tact-ui/commit/125d2d9ce4363198d5bb2c56f6cd9bd40e3fa8ed))
* increase catalog mount timeout in E2E accessibility checks ([52aca20](https://github.com/davidaganov/tact-ui/commit/52aca20fe36024bfc8113f17bfde60997e6e07b1))
* link Figma Community plugin, update docs and assets ([#17](https://github.com/davidaganov/tact-ui/issues/17)) ([34dcced](https://github.com/davidaganov/tact-ui/commit/34dcced8af1118c7b73edf33b52422bff1cb4057))
* **nuxt:** auto-import runThemeTransition ([1d0f4c8](https://github.com/davidaganov/tact-ui/commit/1d0f4c83476e63ee0464b046a61aa1eb98bac673))
* **nuxt:** load only the lazy component, not the whole library ([e3bb5da](https://github.com/davidaganov/tact-ui/commit/e3bb5da419f3a9d594c9d41bf3d4f4ff1dae23c3))
* **nuxt:** make components importable and read the module options ([5a0506f](https://github.com/davidaganov/tact-ui/commit/5a0506f68c6cf0a58086f1893b0fd180d55382bb))
* **overlays:** keep the modal opened last on top ([1ec5ced](https://github.com/davidaganov/tact-ui/commit/1ec5ced2650678a0e7f61f37a4ec79cbc4f3d056))
* **overlays:** stack popups above modals and keep modals open on toast clicks ([0cbb8e5](https://github.com/davidaganov/tact-ui/commit/0cbb8e5aa67cc05bc1a0d8a41306a1c9f57f2a7e))
* **playground:** fit the header on phones and make every caption readable ([e5d190a](https://github.com/davidaganov/tact-ui/commit/e5d190a718b85704e018dc1aa1273d9706485a12))
* **playground:** open the command palette with Ctrl+K ([dd56d88](https://github.com/davidaganov/tact-ui/commit/dd56d88e0ff00e166087901c74ff589863e7f04a))
* **playground:** show the examples of two nested components ([3740305](https://github.com/davidaganov/tact-ui/commit/3740305b1eda71022f7464842f8b101168296dd8))
* polish Liquid Glass, addon theming, charts, and Theme Studio (v1.4.1) ([#36](https://github.com/davidaganov/tact-ui/issues/36)) ([0df463b](https://github.com/davidaganov/tact-ui/commit/0df463b8c8bdc5ee1779542d2cd948daeb871f04))
* refine brand themes, remove web3 preset, and polish controls ([#30](https://github.com/davidaganov/tact-ui/issues/30)) ([6c21ff2](https://github.com/davidaganov/tact-ui/commit/6c21ff21bfcb0a63d3d8b3ceff2ee9116a64ef8a))
* repair dragging by touch and closing popups on iPhones ([#28](https://github.com/davidaganov/tact-ui/issues/28)) ([bd56409](https://github.com/davidaganov/tact-ui/commit/bd56409ecc2e893b7afe8f3a27cdae4968adc48a))
* resolve browser a11y contrast, layout width, and E2E checks ([bf27984](https://github.com/davidaganov/tact-ui/commit/bf279844d71b076e440bc4e975f556b0b7b96f37))
* resolve merge conflicts, update docs, and align tests ([9e717f0](https://github.com/davidaganov/tact-ui/commit/9e717f039e6d70112c4a43142540c6b32c1b6d97))
* **resource-card:** keep other controls out of the card's own action ([9a133b2](https://github.com/davidaganov/tact-ui/commit/9a133b2436d14f456d4c117ce13aa5f0d3327c54))
* restore TactInput focus box, gradient contrast check, and playground samples ([fa0833d](https://github.com/davidaganov/tact-ui/commit/fa0833dc5e298318dadb48fff7d77c1abd096af7))
* scroll tabs that do not fit and announce checked menu items ([b8c2034](https://github.com/davidaganov/tact-ui/commit/b8c20343f13357a1ac81327a4cf0c2caf99829ab))
* **scroll-block:** scroll inside flex and grid layouts again ([d0a1f53](https://github.com/davidaganov/tact-ui/commit/d0a1f53dd3911841723927e8c806fd5178459e90))
* **scroll-lock:** leave the page as it is behind a dialog ([c00e4b8](https://github.com/davidaganov/tact-ui/commit/c00e4b893ab2ada6eea12a99eacd4aca09e17004))
* **search-select:** make the field usable from the keyboard ([f3859ec](https://github.com/davidaganov/tact-ui/commit/f3859eca0046df0dfe1c826f20c27e27a5cccfaf))
* **select, phone-input:** empty options, hover and server search ([cb320d8](https://github.com/davidaganov/tact-ui/commit/cb320d89a730e4cbd6dcb44ea20908995da37fcf))
* **select:** correct popup roles with a search field, working minWidth ([feabafc](https://github.com/davidaganov/tact-ui/commit/feabafc7608981aadf88fc67e2d6772ae80e7571))
* small behaviour fixes across components ([e652102](https://github.com/davidaganov/tact-ui/commit/e6521028bccdbddcf12acfb05cd73f5ed3b678b9))
* **status-page:** hide the separator from screen readers ([c852a85](https://github.com/davidaganov/tact-ui/commit/c852a8594bfca999d65001b260c5c499b8cc47d6))
* **tab-strip:** keep the selected tab readable before JavaScript loads ([0120e92](https://github.com/davidaganov/tact-ui/commit/0120e928ad9b8620c0a03fa4850c14521e234384))
* **tab-strip:** scroll tabs that do not fit ([5f098a7](https://github.com/davidaganov/tact-ui/commit/5f098a7e329847c660868f2fc96d1c83a4cec360))
* **theme:** valid font names, empty options and a stable provider ([7a4c020](https://github.com/davidaganov/tact-ui/commit/7a4c020d652698372bb3d5569f37d5394baef0aa))
* **time-picker:** open the lists at the selected time ([7fa452a](https://github.com/davidaganov/tact-ui/commit/7fa452a79da0106b5080108ff76f4b7c69c8d74d))
* **toasts:** use readable colours in every theme ([714f4b3](https://github.com/davidaganov/tact-ui/commit/714f4b365b9f753478cb5fc8d2739c4b6f72d798))
* **unsaved-changes:** answer on Escape and label "discard" clearly ([8402b26](https://github.com/davidaganov/tact-ui/commit/8402b26058a551dee12aff3b2639fd64e5bf345b))
* **upload:** never lose the original file and report every problem ([cbf86fb](https://github.com/davidaganov/tact-ui/commit/cbf86fb26734000db9d643652c10263da5c07f98))
* use absolute URLs in README and include README in package files ([#19](https://github.com/davidaganov/tact-ui/issues/19)) ([5e51a18](https://github.com/davidaganov/tact-ui/commit/5e51a18876add238f89ec0488d28b367a2d9a4f9))
* **use-theme:** share one theme and hydrate without mismatches ([1f1c8cb](https://github.com/davidaganov/tact-ui/commit/1f1c8cb0e93d260ea4420dc0a45dded9f9b7d2e7))
* wrap TactSchemaForm preview action buttons on narrow viewports ([52d7fe4](https://github.com/davidaganov/tact-ui/commit/52d7fe421f5d225a0cbd3f8abd8542b31882f7c4))


### Miscellaneous Chores

* rename the package to @davidaganov/pure-ui ([fbc6feb](https://github.com/davidaganov/tact-ui/commit/fbc6feb138f9a472f072c5ed1f7a810c1d34231d))
* rename the package to tact-ui ([ee674f5](https://github.com/davidaganov/tact-ui/commit/ee674f53c5d0a4b242edddb9a0e9087d363b3f9a))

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
