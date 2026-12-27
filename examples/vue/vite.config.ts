import tailwindcss from "@tailwindcss/vite"
import vue from "@vitejs/plugin-vue"
import TactUiResolver from "tact-ui/resolver"
import Components from "unplugin-vue-components/vite"
import { defineConfig } from "vite"

export default defineConfig({
  plugins: [
    vue(),
    tailwindcss(),
    Components({
      resolvers: [TactUiResolver()]
    })
  ]
})
