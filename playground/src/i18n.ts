import { computed, ref } from "vue"
import type { ThemeAuditIssue } from "../../src/lib/themeAudit"
import { resolveUiKitLocale } from "../../src/locales"
import en from "./locales/en.json"
import ru from "./locales/ru.json"

export type PlaygroundLang = "en" | "ru"

const STORAGE_KEY = "tact-ui:playground-lang"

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

const dict = { en, ru } as const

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
    case "contrast-text":
      return {
        title: `Текст плохо читается в ${surfaceName} теме`,
        detail: "Контраст основного или приглушённого текста с фоном ниже порога WCAG AA (4.5:1)."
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
