export type UiKitDirection = "ltr" | "rtl"

export type DeepPartial<T> = {
  [K in keyof T]?: T[K] extends object ? DeepPartial<T[K]> : T[K]
}

export interface UiKitMessages {
  common: {
    saveFailed?: string
    required?: string
    back: string
    close: string
    clear: string
    cancel: string
    confirm: string
    save: string
    apply: string
    reset: string
    search: string
    select: string
    loading: string
    noResults: string
    noData: string
    filters: string
    sortBy: string
    field: string
    order: string
    ascending: string
    descending: string
    showing: string
    previous: string
    next: string
    min: string
    max: string
    today: string
    closeConfirmTitle: string
    closeConfirmText: string
    actions: string
    enable: string
    disable: string
    filter: string
    showMore: string
    toggleSubmenu: string
    breadcrumb: string
    panel: string
    hexColor: string
    digit: string
    copy: string
    edit: string
    send: string
    stop: string
    regenerate: string
    addItem: string
    newItem: string
    typeMessage: string
    resize: string
  }
  avatar: {
    change: string
    view: string
    alt: string
  }
  media: {
    add: string
    preview: string
    replace: string
    download: string
    remove: string
    closePreview: string
    clickToUndo: string
    imageManager: string
    selectedImages: string
    maxFiles: string
  }
  dateRange: {
    selectDate: string
    apply: string
    preset1Day: string
    preset3Days: string
    preset1Week: string
    preset1Month: string
  }
  localePicker: {
    title: string
    hint: string
    searchPlaceholder: string
    empty: string
    switchLanguage: string
    enableLocale: string
    disableLocale: string
  }
  toast: {
    success: string
    error: string
    warning: string
    information: string
    notification: string
    persistent: string
  }
  statusPage: {
    goHome: string
  }
  offlineBanner: {
    message: string
  }
  unsavedChangesDialog: {
    title: string
    description: string
    discard: string
    stay: string
  }
}

export interface UiKitLocale {
  code: string
  dir: UiKitDirection
  messages: UiKitMessages
}
