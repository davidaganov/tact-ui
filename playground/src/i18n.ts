import { computed, ref } from "vue"
import type { ThemeAuditIssue } from "../../src/lib/themeAudit"
import { resolveUiKitLocale } from "../../src/locales"

export type PlaygroundLang = "en" | "ru"

const STORAGE_KEY = "pure-ui:playground-lang"

const detectInitialLang = (): PlaygroundLang => {
  if (typeof window === "undefined") return "en"
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    if (saved === "ru" || saved === "en") return saved
  } catch {
    // ignore storage errors
  }
  return navigator.language.toLowerCase().startsWith("ru") ? "ru" : "en"
}

const lang = ref<PlaygroundLang>(detectInitialLang())

const dict = {
  en: {
    nav: {
      themes: "Themes",
      components: "Components",
      search: "Search",
      lightTheme: "Light theme",
      darkTheme: "Dark theme",
      toggleNav: "Toggle navigation",
      gettingStarted: "Getting started",
      overview: "Overview",
      inputs: "Inputs",
      navigation: "Navigation",
      dataDisplay: "Data & Display",
      overlays: "Overlays",
      filtersMedia: "Filters & Media",
      layoutsBlocks: "Layouts & Blocks",
      filterComponents: "Filter components",
      noMatches: "No matches",
      tryAnotherName: "Try another component name"
    },
    palette: {
      title: "Search",
      description: "Jump to any component, theme studio tab or example.",
      placeholder: "Search components, sections or keywords...",
      clear: "Clear search",
      noResultsTitle: "No matching items",
      noResultsDescription: "Try another keyword such as button, table, drawer or colors.",
      hintNavigate: "Navigate",
      hintSelect: "Open",
      hintClose: "Close",
      itemSingular: "result",
      itemPlural: "results",
      componentSubtitle: "Preview, code and API"
    },
    themes: {
      title: "Themes",
      tabs: {
        overview: "Presets",
        colors: "Colors",
        typography: "Typography",
        surfaces: "Surfaces",
        motion: "Motion",
        tokens: "Tokens"
      },
      actions: {
        applyToSite: "Apply to site",
        resetSiteTheme: "Reset site theme",
        siteThemeApplied: "Applied to playground",
        siteThemeReset: "Site theme reset",
        save: "Save",
        export: "Export",
        import: "Import config",
        shuffle: "Shuffle palette",
        reset: "Reset preset",
        cancel: "Cancel",
        copy: "Copy",
        download: "Download",
        close: "Close",
        compare: "Compare",
        replay: "Replay",
        openDialog: "Open dialog",
        resetDark: "Reset dark",
        removeRole: "Remove role"
      },
      inspector: {
        presets: "Presets",
        builtin: "Built-in",
        saved: "Saved",
        accent: "Accent",
        neutral: "Neutral",
        density: "Density",
        compact: "Compact",
        normal: "Normal",
        comfort: "Comfort",
        elevation: "Elevation",
        flat: "Flat",
        subtle: "Subtle",
        raised: "Raised",
        radius: "Radius",
        colorRole: "Color role",
        light: "Light",
        dark: "Dark",
        paletteChroma: "Palette chroma",
        addCustomRole: "Add custom role",
        uniqueSlugError: "Unique slug: letters, digits, hyphens",
        fontPair: "Font pair",
        scale: "Scale",
        headingWeight: "Heading weight",
        bodyWeight: "Body weight",
        tracking: "Tracking",
        lineHeight: "Line height",
        responsiveHeadings: "Responsive headings",
        tabularNumbers: "Tabular numbers",
        background: "Background",
        backgroundIntensity: "Background intensity",
        surface: "Surface",
        blur: "Blur",
        opacity: "Opacity",
        border: "Border",
        contrast: "Contrast",
        borderWidth: "Border width",
        icons: "Icons",
        iconStroke: "Icon stroke",
        iconScale: "Icon scale",
        perComponentRadius: "Per-component radius",
        timing: "Timing",
        speed: "Speed",
        hover: "Hover",
        press: "Press",
        dialog: "Dialog",
        dropdown: "Dropdown",
        pageTransition: "Page transition",
        testEntrance: "Test entrance",
        motionPreviewTitle: "Motion preview",
        motionPreviewBody: "This dialog uses the active timing preset and dialog transition."
      },
      stage: {
        single: "Default",
        lightDark: "Themes",
        compare: "Compare",
        compareAgainst: "Compare against",
        mobileViewport: "Mobile viewport",
        toggleInspector: "Toggle inspector",
        oklchScales: "OKLCH scales",
        oklchHint: "Click to copy HEX · Shift + click for CSS variable",
        entranceTitle: "Entrance & number tween",
        monthlyUsers: "Monthly active users"
      },
      sample: {
        visitors: "Visitors",
        activeSessions: "Active sessions",
        vsLastWeek: "+18% vs last week",
        vsLastYear: "+24% vs last year",
        days7: "7 days",
        months12: "12 months",
        exportCsv: "Export CSV",
        shareReport: "Share report",
        digestTitle: "Weekly digest scheduled",
        digestBody: "Summary will be sent every Monday at 09:00.",
        workspaceSettings: "Workspace settings",
        saved: "Saved",
        draft: "Draft",
        displayName: "Display name",
        billingEmail: "Billing email",
        defaultTeam: "Default team",
        weeklyReports: "Weekly email reports",
        projects: "Projects",
        activeCount: "active",
        findOrCreate: "Find or create project",
        pressPlusHint: "Press + to add this project",
        primary: "Primary",
        soft: "Soft",
        outline: "Outline",
        delete: "Delete"
      },
      exportDialog: {
        title: "Export theme",
        description: "Copy or download the active configuration for your Vue or Nuxt app"
      },
      saveDialog: {
        title: "Save theme",
        description: "Store the current configuration locally to reuse or compare later",
        name: "Name",
        placeholder: "e.g. Finance dark"
      }
    },
    components: {
      title: "Components",
      subtitle: "Browse live component previews, variant matrix and global defaults",
      catalog: "Catalog",
      allCategories: "All",
      propsCount: "props",
      subcomponents: "Related sub-components",
      variantMatrix: "Variant matrix",
      globalDefaults: "Global defaults",
      code: "Code",
      api: "API",
      sandbox: "Sandbox",
      template: "Template",
      fullSfc: "Full SFC",
      variantsGallery: "Variants & states",
      variantsGalleryHint: "Click any example to load it into the sandbox above",
      variants: "Variants",
      sizes: "Sizes",
      colors: "Colors",
      required: "required",
      clickToApply: "Click a value chip to preview it",
      properties: "Properties",
      content: "Content",
      vueTemplate: "Vue template",
      copy: "Copy",
      copied: "Copied",
      props: "Props",
      name: "Name",
      type: "Type",
      default: "Default",
      events: "Events",
      slots: "Slots",
      uiParts: "UI parts",
      seeApiHint: "See API tab for slots and structured props",
      color: "Color",
      interactiveStates: "Interactive states",
      alertsBadges: "Alerts & badges",
      filterTokens: "Filter CSS variables",
      tokensCount: "tokens",
      token: "Token",
      value: "Value",
      noTokens: "No matching tokens",
      noTokensHint: "Try another variable name or value",
      defaultsTitle: "Component defaults",
      defaultsSubtitle: "Change global defaults for this preview. Cancel stays neutral and ghost.",
      viewConfig: "View configuration"
    }
  },
  ru: {
    nav: {
      themes: "Темы",
      components: "Компоненты",
      search: "Поиск",
      lightTheme: "Светлая тема",
      darkTheme: "Тёмная тема",
      toggleNav: "Открыть меню",
      gettingStarted: "Обзор",
      overview: "Матрица и дефолты",
      inputs: "Поля и ввод",
      navigation: "Навигация",
      dataDisplay: "Данные и отображение",
      overlays: "Оверлеи и модалки",
      filtersMedia: "Фильтры и медиа",
      layoutsBlocks: "Лейауты и блоки",
      filterComponents: "Фильтр компонентов",
      noMatches: "Ничего не найдено",
      tryAnotherName: "Попробуйте другое название"
    },
    palette: {
      title: "Поиск",
      description: "Быстрый переход к любому компоненту, настройке темы или примеру.",
      placeholder: "Поиск компонентов, разделов или ключевых слов...",
      clear: "Очистить",
      noResultsTitle: "Ничего не найдено",
      noResultsDescription: "Попробуйте другой запрос: button, table, drawer или цвета.",
      hintNavigate: "Навигация",
      hintSelect: "Открыть",
      hintClose: "Закрыть",
      itemSingular: "результат",
      itemPlural: "результатов",
      componentSubtitle: "Превью, код и API"
    },
    themes: {
      title: "Темы",
      tabs: {
        overview: "Пресеты",
        colors: "Цвета",
        typography: "Типографика",
        surfaces: "Поверхности",
        motion: "Анимации",
        tokens: "Токены"
      },
      actions: {
        applyToSite: "Применить к сайту",
        resetSiteTheme: "Сбросить тему сайта",
        siteThemeApplied: "Тема применена к сайту",
        siteThemeReset: "Тема сайта сброшена",
        save: "Сохранить",
        export: "Экспорт",
        import: "Импорт конфига",
        shuffle: "Случайная палитра",
        reset: "Сбросить пресет",
        cancel: "Отмена",
        copy: "Копировать",
        download: "Скачать",
        close: "Закрыть",
        compare: "Сравнить",
        replay: "Повторить",
        openDialog: "Открыть диалог",
        resetDark: "Сбросить тёмный",
        removeRole: "Удалить роль"
      },
      inspector: {
        presets: "Пресеты",
        builtin: "Встроенные",
        saved: "Сохранённые",
        accent: "Акцент",
        neutral: "Нейтральный",
        density: "Плотность",
        compact: "Компакт",
        normal: "Обычно",
        comfort: "Свободно",
        elevation: "Объём",
        flat: "Плоский",
        subtle: "Мягкий",
        raised: "Приподнятый",
        radius: "Скругление",
        colorRole: "Цветовая роль",
        light: "Светлая",
        dark: "Тёмная",
        paletteChroma: "Насыщенность палитры",
        addCustomRole: "Новая цветовая роль",
        uniqueSlugError: "Уникальное имя: латиница, цифры, дефис",
        fontPair: "Шрифтовая пара",
        scale: "Масштаб",
        headingWeight: "Жирность заголовков",
        bodyWeight: "Жирность текста",
        tracking: "Межбуквенный интервал",
        lineHeight: "Межстрочный интервал",
        responsiveHeadings: "Адаптивные заголовки",
        tabularNumbers: "Табличные цифры",
        background: "Фон",
        backgroundIntensity: "Интенсивность фона",
        surface: "Поверхность",
        blur: "Размытие",
        opacity: "Непрозрачность",
        border: "Рамка",
        contrast: "Контраст рамки",
        borderWidth: "Толщина рамки",
        icons: "Иконки",
        iconStroke: "Толщина обводки",
        iconScale: "Масштаб иконок",
        perComponentRadius: "Скругление по компонентам",
        timing: "Кривая анимации",
        speed: "Скорость",
        hover: "Наведение",
        press: "Нажатие",
        dialog: "Диалог",
        dropdown: "Дропдаун",
        pageTransition: "Переход страниц",
        testEntrance: "Проверить появление",
        motionPreviewTitle: "Превью анимации",
        motionPreviewBody: "Диалог использует текущую кривую и стиль появления."
      },
      stage: {
        single: "По умолчанию",
        lightDark: "Темы",
        compare: "Сравнение",
        compareAgainst: "Сравнить с",
        mobileViewport: "Мобильный вид",
        toggleInspector: "Скрыть или показать панель",
        oklchScales: "Шкалы OKLCH",
        oklchHint: "Клик — скопировать HEX · Shift + клик — CSS-переменная",
        entranceTitle: "Появление и анимация чисел",
        monthlyUsers: "Активных пользователей в месяц"
      },
      sample: {
        visitors: "Посетители",
        activeSessions: "Активные сессии",
        vsLastWeek: "+18% к прошлой неделе",
        vsLastYear: "+24% к прошлому году",
        days7: "7 дней",
        months12: "12 месяцев",
        exportCsv: "Экспорт CSV",
        shareReport: "Поделиться",
        digestTitle: "Еженедельный дайджест",
        digestBody: "Сводка будет отправляться каждый понедельник в 09:00.",
        workspaceSettings: "Настройки воркспейса",
        saved: "Сохранено",
        draft: "Черновик",
        displayName: "Название",
        billingEmail: "Почта для счетов",
        defaultTeam: "Команда по умолчанию",
        weeklyReports: "Еженедельные отчёты",
        projects: "Проекты",
        activeCount: "активных",
        findOrCreate: "Найти или создать проект",
        pressPlusHint: "Нажмите +, чтобы добавить проект",
        primary: "Основная",
        soft: "Мягкая",
        outline: "Контур",
        delete: "Удалить"
      },
      exportDialog: {
        title: "Экспорт темы",
        description: "Скопируйте или скачайте конфигурацию для вашего Vue или Nuxt проекта"
      },
      saveDialog: {
        title: "Сохранить тему",
        description: "Сохраняет текущую конфигурацию локально для повторного использования",
        name: "Название",
        placeholder: "Например, Finance dark"
      }
    },
    components: {
      title: "Компоненты",
      subtitle: "Визуальный каталог компонентов, матрица вариантов и глобальные дефолты",
      catalog: "Каталог",
      allCategories: "Все",
      propsCount: "пропсов",
      subcomponents: "Связанные подкомпоненты",
      variantMatrix: "Матрица вариантов",
      globalDefaults: "Глобальные дефолты",
      code: "Код",
      api: "API",
      sandbox: "Песочница",
      template: "Шаблон",
      fullSfc: "Полный SFC",
      variantsGallery: "Варианты и состояния",
      variantsGalleryHint: "Нажмите на любой пример, чтобы загрузить его в песочницу",
      variants: "Варианты",
      sizes: "Размеры",
      colors: "Цвета",
      required: "обязательный",
      clickToApply: "Нажмите на значение, чтобы примерить его в превью",
      properties: "Свойства",
      content: "Контент",
      vueTemplate: "Шаблон Vue",
      copy: "Копировать",
      copied: "Скопировано",
      props: "Пропсы",
      name: "Имя",
      type: "Тип",
      default: "По умолчанию",
      events: "События",
      slots: "Слоты",
      uiParts: "Части ui",
      seeApiHint: "Слоты и сложные пропсы смотрите во вкладке API",
      color: "Цвет",
      interactiveStates: "Интерактивные состояния",
      alertsBadges: "Алерты и бейджи",
      filterTokens: "Фильтр CSS-переменных",
      tokensCount: "токенов",
      token: "Токен",
      value: "Значение",
      noTokens: "Токены не найдены",
      noTokensHint: "Попробуйте другое имя переменной или значение",
      defaultsTitle: "Глобальные дефолты компонентов",
      defaultsSubtitle:
        "Меняйте значения по умолчанию для этого превью. Кнопка Cancel всегда остаётся neutral и ghost.",
      viewConfig: "Показать конфигурацию"
    }
  }
} as const

const setPlaygroundLang = (next: PlaygroundLang) => {
  lang.value = next
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // ignore storage errors
    }
  }
}

export const localizeAuditIssue = (
  issue: ThemeAuditIssue,
  currentLang: PlaygroundLang
): { title: string; detail: string } => {
  if (currentLang === "en") {
    return { title: issue.title, detail: issue.detail }
  }
  const role = issue.role ?? ""
  const surfaceName = issue.scheme === "dark" ? "тёмной" : "светлой"
  switch (issue.code) {
    case "contrast-solid":
      return {
        title: `Контраст текста на solid ${role}`,
        detail: `Текст на заливке ${role} ниже порога WCAG AA (4.5:1).`
      }
    case "contrast-soft":
      return {
        title: `Контраст soft ${role}`,
        detail: `Текст на мягком фоне ${role} (бейджи, soft-кнопки) ниже 4.5:1.`
      }
    case "contrast-surface":
      return {
        title: `${role} сливается со ${surfaceName} поверхностью`,
        detail: `Залитые элементы ${role} слабо отделяются от фона карточек.`
      }
    case "contrast-apca":
      return {
        title: `Низкий перцептивный контраст (APCA) у ${role}`,
        detail: `Контраст текста на заливке ${role} ниже порога WCAG 3 Draft (Lc 58).`
      }
    case "contrast-semantic-collision":
      return {
        title: `Семантические роли слишком похожи`,
        detail: `Статусные цвета (success, warning, danger, info) должны чётко различаться между собой.`
      }
    case "radius-scale-monotonic":
      return {
        title: "Нарушена глобальная иерархия радиусов",
        detail:
          "Шкала скруглений должна расти пропорционально (xs < md < xl), чтобы карточки, контролы и мелкие элементы визуально различались."
      }
    case "radius-button-card":
      return {
        title: "Радиус кнопок больше радиуса карточек",
        detail: "Внутренние элементы со скруглением больше контейнера ломают вложенность."
      }
    case "radius-input-card":
      return {
        title: "Радиус полей ввода больше радиуса карточек",
        detail: "Поля внутри карточек должны иметь меньший или равный радиус скругления."
      }
    case "radius-badge-proportion":
      return {
        title: "Скругление бейджа совпадает или больше радиуса карточки",
        detail:
          "Маленькие не-pill бейджи должны иметь пропорционально меньший радиус, чем крупные карточки."
      }
    case "radius-nested-collapse":
      return {
        title: "Вложенный радиус схлопнулся внутри скруглённого контрола",
        detail:
          "По формуле концентричности (outer - inset) вложенный элемент должен сохранять минимум 3px радиуса."
      }
    case "radius-corner-intrusion":
      return {
        title: "Скругление карточки «съедает» зону контента в углах",
        detail:
          "Внутренний padding карточки должен быть >= 0.45 от её радиуса, чтобы текст не прилипал к дуге."
      }
    case "radius-concentric-mismatch":
      return {
        title: "Острые контролы внутри сильно скруглённых карточек",
        detail:
          "Большой разрыв между радиусом карточки и внутренних контролов нарушает концентричность."
      }
    case "radius-dropdown-dialog":
      return {
        title: "Радиус дропдаунов больше радиуса диалогов",
        detail: "Выпадающие меню выглядят несогласованно, если они круглее модальных окон."
      }
    case "spacing-grid-alignment":
      return {
        title: "Отступы сбились с 4px-сетки",
        detail: "Базовые отступы, промежутки и высоты контролов должны быть кратны 4px."
      }
    case "spacing-outer-inner-ratio":
      return {
        title: "Внешний отступ контейнера меньше внутреннего",
        detail:
          "Padding карточки должен быть больше или равен gap и cell-padding, а wide-padding — больше базового."
      }
    case "spacing-control-alignment":
      return {
        title: "Разъехались высоты кнопок и полей ввода",
        detail:
          "Размеры должны строго расти (sm < md < lg) и совпадать у кнопок и инпутов в одном ряду."
      }
    case "spacing-control-inset":
      return {
        title: "Нарушены пропорции внутреннего отступа контрола",
        detail:
          "Inset вложенного элемента должен быть <= текстового отступа, кратен 2px и оставлять минимум 16px внутренней высоты."
      }
    case "spacing-touch-target":
      return {
        title: "Базовая высота контролов меньше 32px",
        detail: "Средние кнопки и поля ввода должны быть не ниже 32px для удобного взаимодействия."
      }
    case "type-scale":
      return {
        title: "Размер основного шрифта вне комфортного диапазона",
        detail: "Рекомендуемый базовый размер текста для UI-контролов — от 12px до 18px."
      }
    case "type-line-height":
      return {
        title: "Межстрочный интервал вне оптимального диапазона",
        detail: "Значения ниже 1.25 выглядят сжато, а выше 1.85 ломают многострочное выравнивание."
      }
    case "type-weight-hierarchy":
      return {
        title: "Слабый контраст жирности заголовка и текста",
        detail: "Оставляйте разницу минимум в 100 единиц между заголовками и основным текстом."
      }
    case "type-tracking":
      return {
        title: "Экстремальный межбуквенный интервал",
        detail: "Слишком узкий или широкий трекинг ухудшает читаемость подписей и таблиц."
      }
    case "surface-glass-legibility":
      return {
        title: "Низкая непрозрачность стекла при слабом размытии",
        detail: "Увеличьте opacity (от 0.45) или blur (от 8px), чтобы текст оставался читаемым."
      }
    case "surface-flat-borderless":
      return {
        title: "Плоские карточки без рамки",
        detail: "Без тени и обводки границы карточек сливаются с фоном страницы."
      }
  }
}

export const usePlaygroundI18n = () => {
  const t = computed(() => dict[lang.value])
  const kitLocale = computed(() => resolveUiKitLocale(lang.value))
  return {
    lang,
    t,
    kitLocale,
    setLang: setPlaygroundLang
  }
}
