import { defineComponent, onBeforeUnmount, onMounted } from "vue"

/** `theme-base.css` drops the lock of Reka UI from `<body>` while this attribute is on `<html>` */
const MENU_ATTRIBUTE = "data-ui-menu-open"

let openMenuCount = 0

/** Whether the app itself hides or scrolls the overflow of `<body>`, apart from the lock */
const isBodyClipped = (): boolean => {
  const { body } = document
  const { overflow } = body.style
  body.style.overflow = ""
  const isClipped = /auto|scroll|hidden|clip/.test(getComputedStyle(body).overflowY)
  body.style.overflow = overflow
  return isClipped
}

/**
 * Lets the page scroll while a menu is open. Reka UI locks `<body>` for every modal menu, but only a
 * modal one keeps the closing click from reaching the page. It renders nothing and goes inside the
 * menu, so that it is mounted exactly as long as the lock.
 */
export const ScrollUnderMenu = defineComponent({
  setup() {
    let isCounted = false

    onMounted(() => {
      if (isBodyClipped()) return
      isCounted = true
      openMenuCount += 1
      document.documentElement.setAttribute(MENU_ATTRIBUTE, "")
    })

    onBeforeUnmount(() => {
      if (!isCounted) return
      openMenuCount -= 1
      if (openMenuCount === 0) document.documentElement.removeAttribute(MENU_ATTRIBUTE)
    })

    return () => null
  }
})
