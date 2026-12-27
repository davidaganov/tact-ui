# Аудит Reka UI 2.13.1 vs TactUI: за пределами компонентов

После реализации P0–P3 в TactUI насчитывается **154 публичных компонента**, и разрыв по базовому каталогу UI-элементов с Reka UI практически закрыт. Этот документ фиксирует всё остальное, что есть в `reka-ui@2.13.1` (`packages/core`, `packages/plugins`, `docs/`, `bench/`, `.histoire/`, `.github/workflows/`), но пока отсутствует в TactUI: архитектуру, утилиты, интеграции, сайт документации с примерами, тестирование, бенчмарки и релизную инфраструктуру.

---

## 1. Остаток по примитивам, утилитам и composables

Даже после P0–P3 у Reka UI есть слой низкоуровневых строительных блоков и публичных утилит, которые помогают пользователям собирать собственные нестандартные паттерны поверх кита.

| Категория                      | Что есть в Reka UI 2.13.1                                                                                                                              | Состояние в TactUI                                                                                                                         | Стоит ли брать                                                                                                                            |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| **A11y / DOM-примитивы**       | `VisuallyHidden`, `FocusScope`, `DismissableLayer` / `DismissableLayerBranch`, `RovingFocusGroup`, `Presence`, `Primitive` + `Slot` (`as` / `asChild`) | Используются внутри, наружу не экспортируются                                                                                              | **Да (выборочно):** `TactVisuallyHidden` нужен почти в каждом приложении; `FocusScope` / `RovingFocus` — при появлении кастомных виджетов |
| **Композиционные composables** | `createContext`, `useForwardProps`, `useForwardPropsEmits`, `useForwardExpose`, `useEmitAsProps`, `useId`, `useStateMachine`                           | Внутренние хелперы без публичного экспорта                                                                                                 | **Частично:** `useForwardPropsEmits` и `createContext` полезны командам, которые делают обёртки над TactUI                                |
| **Локализация, даты, фильтры** | `useDateFormatter`, `useFilter`, `useLocale`, `useDirection` (RTL), `reka-ui/date`                                                                     | Есть `useUiKitConfig` (11 локалей), но нет публичных `useDateFormatter`, `useFilter`, системной проверки RTL                               | **Да:** RTL-проверка (`dir="rtl"`) и `useDateFormatter` усилят формы и таблицы                                                            |
| **Безопасность (CSP)**         | `useNonce` (проброс CSP `nonce` в inline-стили/порталы)                                                                                                | Нет поддержки CSP `nonce` в `TactProvider`                                                                                                 | **Да:** критично для enterprise-приложений со строгим Content-Security-Policy                                                             |
| **Цветовые утилиты**           | `parseColor`, `convertToRgb`/`Hsl`/`Hsb`, `colorToString`, `isValidColor`, `getChannelName`, `getAreaGradient`                                         | Есть OKLCH-движок темы (`resolveUiTheme`, `contrastRatio`), но нет утилит парсинга/конвертации пользовательских цветов                     | **Опционально:** только если развивать встроенный редактор цветов                                                                         |
| **Остаток компонентов**        | `Combobox` (полноценный стилизованный с async + свободным вводом), `ToggleGroup`, `RangeCalendar` (с `fixedWeeks` / `unavailable` matchers)            | Покрыто частично: `TactSearchSelect` + `TactAutocomplete` (`<datalist>`), `TactPillGroup` + `TactButton(pressed)`, `TactDateRangeCalendar` | **По запросу:** `Combobox` с async-подгрузкой и свободным вводом стоит рассмотреть отдельно                                               |

---

## 2. Новые платформенные возможности и интеграции Reka UI 2.13.1

### 2.1. `reka-ui/agent` и WebMCP

У Reka UI появился отдельный опциональный entrypoint `reka-ui/agent` (`createAgent`, `AgentPlugin`, `registerTools`, `agentTools`):

- Предоставляет AI-агентам 3 структурированных инструмента: **`snapshot`** (состояние и доступные действия компонентов на странице), **`query`** (поиск по тексту/типу/внутри списков и скрытых вкладок), **`act`** (пакетное выполнение шагов через реальную модель компонента, а не клики по DOM).
- Поддерживает WebMCP в браузере, хук подтверждения опасных действий (`allow`), редактирование секретных полей (`PinInput` отдаёт `"[redacted]"`), и нулевой оверхед, пока мост не подключён.
- **Что это даёт TactUI:** TactUI уже имеет сильную AI-историю (`llms.txt`, `llms-full.txt`, `tokens.json`, `DESIGN_SYSTEM.md`, `skills/tact-ui`). Добавление `tact-ui/agent` (или прозрачная совместимость с `reka-ui/agent` для всех наших обёрток) сделает TactUI-приложения нативно управляемыми для браузерных и встроенных AI-агентов.

### 2.2. Интеграции со сборщиками (`packages/plugins`)

| Entrypoint в Reka UI | Назначение                                                                                          | Состояние в TactUI                                                                       |
| -------------------- | --------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `reka-ui/resolver`   | Резолвер для `unplugin-vue-components` (автоимпорт в Vite/Vue-проектах без Nuxt, с опцией `prefix`) | **Нет** (есть только `tact-ui/nuxt`)                                                     |
| `reka-ui/namespaced` | Объектные неймспейсы (`Dialog.Root`, `Dialog.Content`) с автогенерацией                             | **Нет** (актуально для составных семейств: `Table.*`, `Drawer.*`, `Sidebar.*`, `Chat.*`) |
| `reka-ui/constant`   | Машиночитаемый реестр всех компонентов и утилит                                                     | Частично (`tokens.json` есть, но списка компонентов как JS-экспорта нет)                 |
| `reka-ui/nuxt`       | Nuxt-модуль с автоимпортом и префиксом                                                              | **Есть** (`tact-ui/nuxt` с per-component lazy-загрузкой)                                 |

---

## 3. Сайт документации, Playground и Примеры (`docs/` vs `playground/`)

В TactUI уже есть сильный интерактивный **Theme Inspector**, **Component Explorer**, переключение пресетов, сравнение тем, адаптивные фреймы (Desktop/Tablet/Mobile) и **Source Explorer**. Но у сайта Reka UI (`docs/` на VitePress) есть целый ряд вещей, которых нашему playground заметно не хватает:

### 3.1. Структурированные руководства (Guides & Overview)

У Reka UI документация состоит не только из каталога компонентов, но и из 17 полноценных гайдов:

- **Overview:** Introduction, Getting Started, Installation (вкладки `pnpm` / `npm` / `yarn` / `bun`, настройка Vite и Nuxt), Accessibility, Releases.
- **Guides:** Styling, Animation/Transition, Composition, Controlled State, Server-Side Rendering, i18n / RTL, Virtualization, Dates, Inject Context, Namespaced Components, Migration, Agents & WebMCP.

В TactUI часть этих знаний лежит в `DESIGN_SYSTEM.md` и `README.md`, но на сайте playground их нет в виде читаемого раздела с навигацией и примерами.

### 3.2. Библиотека из 30 прикладных рецептов (`docs/content/examples/`)

Помимо базовых демо одного компонента, в Reka UI есть отдельный раздел **Examples** — готовые продуктовые композиции из нескольких компонентов:

- **Формы и выбор:** `ComboboxAsync`, `ComboboxTagsInput`, `ComboboxTextarea` (`@mention` внутри textarea), `ComboboxVirtualized`, `ListboxTransfer` (два списка с переносом), `StepperFormWizard` (со схемой валидации), `PinInputOtp`, `SliderNumberField`.
- **Даты и фильтры:** `DateRangePresets`, `DatePickerViewSwitching`, `MenuFilter`, `TreeMultiSelect`.
- **Оверлеи и навигация:** `DialogCommandTabs`, `DialogGestureDriven`, `DialogResponsiveDrawer` (адаптивно Dialog на десктопе / Drawer на мобильном!), `DialogUnsavedChanges`, `NavigationMegaMenu`, `NavigationMobileNav`, `ToastUndo`.
- **Рабочие области и визуализация:** `SplitterIdeLayout`, `ToolbarRichText`, `TooltipCursor` (тултип, следующий за курсором), `ProgressCircular`, `AvatarStack`.

В TactUI в `playground` сейчас в основном изолированные карточки отдельных компонентов; раздел **Recipes / Patterns** с 10–15 реальными экранами (форма настроек, фильтруемая таблица, IDE-раскладка, адаптивный Dialog→Drawer, toast с Undo) резко повысит практическую ценность документации.

### 3.3. Контрактная документация на странице каждого компонента

На каждой странице компонента в Reka UI автоматически и вручную собрано 6 блоков, из которых в `Explorer.vue` TactUI сейчас есть только часть:

| Блок на странице компонента                                            | Reka UI `docs/`                                             | TactUI `playground/`                                                         |
| ---------------------------------------------------------------------- | ----------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Интерактивное превью + переключение вариантов                          | ✅ (+ вкладки **Tailwind / CSS**)                           | ✅ (+ live-контролы пропсов, темы, Desktop/Tablet/Mobile)                    |
| Открытие примера в облаке (**StackBlitz / CodeSandbox**)               | ✅ (`Stackblitz.vue`, `CodeSandbox.vue`)                    | ❌                                                                           |
| **Props / Emits / Slots / Methods** таблицы                            | ✅ (автогенерация через `vue-component-meta`)               | Частично (парсер `component-catalog.mjs` для props/slots, без emits/methods) |
| **Data Attributes** таблица (`[data-state]`, `[data-disabled]` и др.)  | ✅ (`DataAttributesTable.vue`)                              | ❌                                                                           |
| **CSS Variables / Design Tokens** таблица по компоненту                | ✅ (`CssVariablesTable.vue`)                                | ❌ (токены только на общей странице Foundations)                             |
| **Keyboard Interactions** таблица (`Tab`, `Enter`, `Escape`, `Arrow*`) | ✅ (`KeyboardTable.vue`)                                    | ❌                                                                           |
| Ссылка на **WAI-ARIA APG** паттерн + блок **Features**                 | ✅ (`aria:` в frontmatter + `Highlights.vue`)               | ❌                                                                           |
| **Anatomy** (схема вложенности частей и слотов)                        | ✅                                                          | ❌                                                                           |
| **Copy / Download as Markdown** для LLM прямо на странице              | ✅ (`vitepress-plugin-llms` + `<llm-only>`/`<llm-exclude>`) | ❌ (только общие файлы `llms.txt` / `llms-full.txt`)                         |
| Полнотекстовый поиск по документации и примерам                        | ✅ (`minisearch`)                                           | Частично (Command Palette ищет по названиям компонентов, не по содержимому)  |
| **Showcase** (витрина реальных проектов на ките)                       | ✅ (`showcase.md`)                                          | ❌                                                                           |

### 3.4. Изолированная среда разработки историй (`.histoire/`)

Reka UI использует **Histoire** (`*.story.vue`) для отладки крайних и редких состояний компонентов отдельно от публичного сайта документации. В TactUI эту роль частично играет `playground/src/e2e/E2eFixture.vue`, но визуально просматривать крайние кейсы без запуска Playwright неудобно.

---

## 4. Тестирование, бенчмарки производительности и CI/CD

| Практика в Reka UI 2.13.1                         | Что именно делает                                                                                                                                                                                                                                                                                          | Состояние в TactUI                                                                                       |
| ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| **Браузерные бенчмарки (`packages/core/bench/`)** | Меряют собранный `dist/` в Chromium: `mount ms`, `µs / inst`, JS heap (`heap KB / inst`), память после unmount (`after unmount KB`), `leaked nodes / inst` (детекция утечек памяти и DOM!), время взаимодействия до layout и paint, списки на 1 000 / 5 000 строк + `bench:compare before.json after.json` | Нет (есть только `size-limit` и `check-consumer-size`)                                                   |
| **Расширенный `package-check/run.mjs`**           | Упаковывает tarball и проверяет: `publint`, **`@arethetypeswrong/cli` (`attw`)** во всех режимах (`node10`, `node16` CJS/ESM, `bundler`), отсутствие тестовых файлов в пакете, целостность `source map`, загрузку каждого entrypoint в Node, `tsc` потребителя под 3 режима `moduleResolution`             | Есть `publint` + `check-nuxt-components.mjs`, нет `attw`, проверки `source map` и `tsc` потребителя в CI |
| **Постоянные consumer-песочницы в репо**          | `playground/vue3` и `playground/nuxt` лежат прямо в монорепо для быстрой проверки интеграции                                                                                                                                                                                                               | Нет (проверяли вручную через временные проекты)                                                          |
| **ESLint a11y для Vue-шаблонов**                  | `eslint-plugin-vuejs-accessibility` ловит нарушения доступности в `.vue` статически на этапе линтинга                                                                                                                                                                                                      | Нет (только runtime `axe-core` в тестах)                                                                 |
| **Vitest Browser Mode (`*.browser.test.ts`)**     | Колоцированные компонентные тесты в реальном Chromium с `@vitest/browser-playwright` и `userEvent` (trusted events)                                                                                                                                                                                        | Есть E2E Playwright в `e2e/` и `happy-dom` в `__tests__/`                                                |
| **PR-превью пакетов (`pkg.pr.new`)**              | На каждый PR публикует устанавливаемый snapshot-пакет (`pkg.pr.new`), который можно сразу поставить в реальный проект                                                                                                                                                                                      | Нет                                                                                                      |
| **Гигиена репозитория**                           | `commitlint` (Conventional Commits), `lint-staged` + `simple-git-hooks`, `typos.toml` + CI `typo-check.yml`, `renovate.json`, шаблоны Issues/Discussions/PR                                                                                                                                                | Есть `scripts/install-hooks.mjs`, нет `commitlint`, `typos`, `renovate`                                  |

---

## 5. В чём TactUI уже сильнее Reka UI (что важно сохранить)

Сравнение должно быть двусторонним — у TactUI есть сильные стороны, которых нет в Reka UI по дизайну:

- **Готовая математическая дизайн-система:** OKLCH-генератор, 8 пресетов, автоматический контраст WCAG 2.2 AA + APCA, 228-тестовая матрица дизайн-системы, единая 4px-сетка высот контролов и концентрические радиусы.
- **Продуктовые блоки и готовые экраны:** `TactDataTable`, `TactCommandPalette`, `TactAppShell`, медиа-менеджер (`TactImagesPanel`, `TactUploadDropzone`, `TactImagePreviewDialog`), `TactFilterMenu`, `TactSortingMenu`, мобильные примитивы (`TactActionSheet`, `TactMobileTabBar`), чат-блоки (`TactChatComposer`, `TactChatMessage`).
- **Встроенная локализация:** 11 готовых локалей из коробки.
- **Живой визуальный конфигуратор тем** прямо в playground с экспортом токенов и проверкой геометрии всех пресетов в реальном Chromium.

---

## 6. Приоритетный план внедрения для TactUI

### Очередь 1 — Быстрые победы (высокий эффект, низкая сложность)

1. **`tact-ui/resolver`** для `unplugin-vue-components` (с опцией `prefix`) — закроет автоимпорт для обычных Vue/Vite-проектов без Nuxt.
2. **Усиление `check:pkg`:** добавить `@arethetypeswrong/cli` (`attw`), проверку целостности `source map` и отсутствия тестовых файлов в tarball.
3. **`eslint-plugin-vuejs-accessibility`** — статическая проверка a11y в `.vue`-шаблонах.
4. **Обогащение страниц компонентов в `Explorer.vue`:**
   - парсинг `emits` и `expose`/methods (через `vue-component-meta` или расширение `component-catalog.mjs`);
   - таблицы **Keyboard Interactions**, **Data Attributes** и **CSS Tokens**;
   - ссылки на **WAI-ARIA APG** и кнопка **Copy as Markdown** (для удобной передачи контекста в AI-ассистенты).
5. **Публичные утилиты первой необходимости:** `TactVisuallyHidden`, поддержка CSP `nonce` в `TactProvider`, а также проверка и документирование RTL (`dir="rtl"`).

### Очередь 2 — Зрелость экосистемы и документации

1. **Раздел Guides & Recipes** (внутри playground или на базе VitePress):
   - гайды: Getting Started, Installation (Vite / Nuxt / Tailwind v4), Theming, Forms & Validation, SSR, i18n & RTL, Accessibility, Migration;
   - 10–15 многокомпонентных рецептов (`Responsive Dialog/Drawer`, `Async Combobox`, `Form Wizard`, `IDE Splitter Layout`, `DataTable + Filters + Bulk Actions`, `Toast with Undo`).
2. **Кнопка «Open in StackBlitz»** для примеров в playground.
3. **Постоянные smoke-проекты** (`examples/vue`, `examples/nuxt`) и workflow `pkg.pr.new` для тестирования PR в реальных проектах.
4. **Браузерный бенчмарк памяти и производительности** (по образцу `packages/core/bench/`): отслеживание утечек DOM/heap после unmount и регрессий на больших таблицах/списках.

### Очередь 3 — Стратегические и опциональные направления

1. **`tact-ui/agent` (WebMCP):** проверить совместимость компонентов TactUI с `reka-ui/agent` и/или добавить собственный адаптер для `TactForm`, `TactDataTable`, `TactDrawer`, `TactCommandPalette`.
2. **`tact-ui/namespaced`:** объектные неймспейсы для составных семейств (`Table.*`, `Drawer.*`, `Sidebar.*`, `Chat.*`).
