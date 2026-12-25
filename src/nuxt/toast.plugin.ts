import { defineNuxtPlugin } from "#app"
import type { App } from "vue"
import { createToast } from "../composables/useToast"

interface ToastPlugin {
  name: string
  setup: (nuxtApp: { vueApp: App }) => void
}

// The type is written out so that the published declarations do not refer to `#app`
const toastPlugin: ToastPlugin = defineNuxtPlugin({
  name: "tact-ui:toast",
  setup(nuxtApp) {
    nuxtApp.vueApp.use(createToast())
  }
})

export default toastPlugin
