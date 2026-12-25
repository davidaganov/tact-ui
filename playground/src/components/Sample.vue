<script setup lang="ts">
import catalog from "virtual:pure-catalog"
import { onMounted, onUnmounted, shallowRef } from "vue"
import type { UiTheme } from "../../../src"
import { type PlaygroundLang, usePlaygroundI18n } from "../i18n"
import { isViewportIsolated } from "../samples"
import ComponentPreview from "./ComponentPreview.vue"

const state = shallowRef<{
  name: string
  values: Record<string, unknown>
  text: string
  theme: UiTheme
  dark: boolean
  lang: PlaygroundLang
}>()
const { setLang } = usePlaygroundI18n()

const receive = (event: MessageEvent) => {
  if (
    event.origin !== location.origin ||
    event.source !== parent ||
    event.data?.type !== "pure-preview" ||
    !catalog.some((entry) => entry.name === event.data.name)
  )
    return

  if (event.data.lang === "en" || event.data.lang === "ru") setLang(event.data.lang)
  state.value = event.data
}
onMounted(() => {
  window.addEventListener("message", receive)
  parent.postMessage("pure-ready", location.origin)
})
onUnmounted(() => window.removeEventListener("message", receive))
</script>

<template>
  <component-preview
    v-if="state"
    framed
    :full-bleed="isViewportIsolated(state.name)"
    :name="state.name"
    :values="state.values"
    :text="state.text"
    :theme="state.theme"
    :dark="state.dark"
  />
</template>
