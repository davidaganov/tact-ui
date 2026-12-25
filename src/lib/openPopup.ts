/**
 * Whether a menu, a list or a calendar is open. A click outside is meant for the popup, but the dialog
 * under it gets the same event and would close too. Tooltips have other states and do not count.
 */
export const hasOpenPopup = (): boolean =>
  typeof document !== "undefined" &&
  document.querySelector('[data-reka-popper-content-wrapper] > [data-state="open"]') !== null
