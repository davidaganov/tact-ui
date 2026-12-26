import "@fontsource-variable/dm-sans"
import "@fontsource-variable/nunito-sans"
import { createApp } from "vue"
import { createToast } from "../../src"
import "./style.css"

const app = location.search === "?sample" ? import("./components/Sample.vue") : import("./App.vue")
void app.then(({ default: root }) => {
  createApp(root).use(createToast()).mount("#app")

  const loadExtraFonts = () => {
    void Promise.all([
      import("@fontsource-variable/inter"),
      import("@fontsource-variable/geist"),
      import("@fontsource-variable/manrope"),
      import("@fontsource-variable/playfair-display"),
      import("@fontsource-variable/space-grotesk"),
      import("@fontsource-variable/onest"),
      import("@fontsource-variable/unbounded")
    ])
  }

  if ("requestIdleCallback" in window) {
    window.requestIdleCallback(loadExtraFonts, { timeout: 2500 })
  } else {
    setTimeout(loadExtraFonts, 1500)
  }
})
