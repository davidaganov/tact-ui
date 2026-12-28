export type UiKitDirection = "ltr" | "rtl"

export type DeepPartial<T> = {
  [K in keyof T]?: NonNullable<T[K]> extends object ? DeepPartial<NonNullable<T[K]>> : T[K]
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
    accentColor?: string
    customColor?: string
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
  /** What screen readers say, with the keys of `translations` from the `ConfigProvider` of Reka UI */
  screenReader?: {
    calendarLabel?: string
    carouselRoleDescription?: string
    carouselSlideRoleDescription?: string
    colorAreaRoleDescription?: string
    colorAreaThumbRoleDescription?: string
    colorChannelRed?: string
    colorChannelGreen?: string
    colorChannelBlue?: string
    colorChannelHue?: string
    colorChannelSaturation?: string
    colorChannelLightness?: string
    colorChannelBrightness?: string
    colorChannelAlpha?: string
    colorSwatchRoleDescription?: string
    colorSwatchTransparent?: string
    dateFieldEmpty?: string
    numberFieldRoleDescription?: string
    numberFieldIncrement?: string
    numberFieldDecrement?: string
    stepperAnnouncement?: string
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
  /** @deprecated No component shows these texts any more */
  localePicker?: {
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
  scheduler?: {
    today: string
    add: string
    save: string
    delete: string
    cancel: string
    previousPeriod: string
    nextPeriod: string
    emptyPeriod: string
    viewWeek: string
    viewDay: string
    viewMonth: string
    viewTimeline: string
    viewAgenda: string
    newEvent: string
    editEvent: string
    title: string
    titlePlaceholder: string
    titleRequired: string
    date: string
    start: string
    duration: string
    hourUnit: string
    location: string
    locationPlaceholder: string
    resource: string
    none: string
    notes: string
    notesPlaceholder: string
    color: string
  }
  editor?: {
    modeRich: string
    modeMarkdown: string
    modePreview: string
    formatting: string
    undo: string
    redo: string
    linkPlaceholder: string
    imageUrlPlaceholder: string
    altPlaceholder: string
    apply: string
    cancel: string
    markdownPlaceholder: string
    richHint: string
    words: string
    chars: string
    selectionFormatting: string
    bold: string
    italic: string
    underline: string
    strikethrough: string
    inlineCode: string
    addLink: string
    slashCommands: string
  }
  code?: {
    copyCode: string
    copyCommand: string
    copied: string
    expand: string
    collapse: string
    split: string
    unified: string
    packageManager: string
  }
  table?: {
    searchPlaceholder: string
    emptyText: string
    columns: string
    exportCsv: string
    clearSelection: string
    selectAll: string
    selectRow: string
    toggleDetails: string
    pin: string
    pinnedLeft: string
    pinnedRight: string
  }
  forms?: {
    back: string
    next: string
    finish: string
    submit: string
    add: string
    remove: string
    moveUp: string
    moveDown: string
    resetDraft: string
  }
  kanban?: {
    filterPlaceholder: string
    clearFilters: string
    allTags: string
    allAssignees: string
    noSwimlanes: string
    columnNamePlaceholder: string
    cancelAddColumn: string
    editCard: string
    taskTitlePlaceholder: string
    detailsPlaceholder: string
    tagPlaceholder: string
    cardTitlePlaceholder: string
    expandColumn: string
    collapseColumn: string
    columnActions: string
    addToColumn: string
    movePrevColumn: string
    moveNextColumn: string
    moveUp: string
    moveDown: string
  }
  maps?: {
    searchPlaceholder: string
    addressSuggestions: string
    searching: string
    mapLayer: string
    zoomIn: string
    zoomOut: string
    recenter: string
    locateMe: string
  }
}

export interface UiKitLocale {
  code: string
  dir: UiKitDirection
  messages: UiKitMessages
}
