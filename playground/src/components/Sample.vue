<script setup lang="ts">
import catalog from "virtual:pure-catalog"
import { onMounted, onUnmounted, shallowRef } from "vue"
import { runThemeTransition, TactScrollBlock, type UiTheme } from "../../../src"
import { type PlaygroundLang, usePlaygroundI18n } from "../i18n"
import { isViewportIsolated } from "../samples"
import ComponentPreview from "./ComponentPreview.vue"

const state = shallowRef<{
  name: string
  values: Record<string, unknown>
  text: string
  theme: UiTheme
  dark: boolean
  thumbnail?: boolean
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

  const apply = () => {
    if (event.data.lang === "en" || event.data.lang === "ru") setLang(event.data.lang)
    document.documentElement.classList.toggle("dark", Boolean(event.data.dark))
    document.documentElement.style.overflow = event.data.thumbnail ? "hidden" : ""
    state.value = event.data
  }
  if (state.value && state.value.dark !== event.data.dark) {
    void runThemeTransition(apply)
  } else {
    apply()
  }
}
onMounted(() => {
  window.addEventListener("message", receive)
  parent.postMessage("pure-ready", location.origin)
})
onUnmounted(() => {
  window.removeEventListener("message", receive)
  document.documentElement.style.overflow = ""
})
</script>

<template>
  <tact-scroll-block
    v-if="state?.thumbnail"
    class="h-screen w-full"
    type="hover"
  >
    <component-preview
      framed
      thumbnail
      :full-bleed="isViewportIsolated(state.name)"
      :name="state.name"
      :values="state.values"
      :text="state.text"
      :theme="state.theme"
      :dark="state.dark"
    />
  </tact-scroll-block>
  <component-preview
    v-else-if="state"
    framed
    :full-bleed="isViewportIsolated(state.name)"
    :name="state.name"
    :values="state.values"
    :text="state.text"
    :theme="state.theme"
    :dark="state.dark"
  />
</template>

<style>
html,
body {
  scrollbar-gutter: auto;
  overflow: hidden;
}
</style>
