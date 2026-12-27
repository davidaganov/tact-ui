<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from "vue"
import type { UiTheme } from "../../../src"
import { usePlaygroundI18n } from "../i18n"

const props = defineProps<{
  name: string
  values: Record<string, unknown>
  text: string
  theme: UiTheme
  dark: boolean
  thumbnail?: boolean
}>()
const frame = ref<HTMLIFrameElement>()
const { lang } = usePlaygroundI18n()
const send = () =>
  frame.value?.contentWindow?.postMessage(
    JSON.parse(JSON.stringify({ type: "pure-preview", ...props, lang: lang.value })),
    location.origin
  )
watch(props, send, { deep: true })
watch(lang, send)
const ready = (event: MessageEvent) => {
  if (
    event.source === frame.value?.contentWindow &&
    event.origin === location.origin &&
    event.data === "pure-ready"
  )
    send()
}
onMounted(() => window.addEventListener("message", ready))
onUnmounted(() => window.removeEventListener("message", ready))
</script>
<template>
  <iframe
    ref="frame"
    src="?sample"
    :loading="props.thumbnail ? 'lazy' : 'eager'"
    :tabindex="props.thumbnail ? -1 : undefined"
    :title="name + ' preview'"
    class="h-full w-full border-0"
    @load="send"
  />
</template>
