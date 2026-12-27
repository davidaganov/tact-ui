import tailwindcss from "@tailwindcss/vite"

export default defineNuxtConfig({
  compatibilityDate: "2026-01-01",
  modules: ["tact-ui/nuxt"],
  css: ["tact-ui/tokens.css", "tact-ui/theme.css"],
  tactUi: {
    prefix: "Tact",
    components: true,
    composables: true,
    toast: true
  },
  vite: {
    plugins: [tailwindcss()]
  }
})
