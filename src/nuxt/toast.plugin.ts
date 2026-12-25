import type { App } from "vue"
import { createToast } from "../composables/useToast"

interface NuxtAppLike {
  vueApp: App
}

export default function tactUiToastPlugin(nuxtApp: NuxtAppLike) {
  nuxtApp.vueApp.use(createToast())
}
