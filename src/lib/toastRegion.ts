/**
 * Reka UI reports a click on a toast as an interaction "outside" the open modal.
 * Modals use this check so that dismissing a toast does not dismiss them too.
 */
export const isToastInteraction = (event: Event) => {
  const { originalEvent } = (event as CustomEvent<{ originalEvent?: Event } | null>).detail ?? {}
  const target = (originalEvent ?? event).target
  return target instanceof Element && target.closest("[data-ui-toasts]") !== null
}
