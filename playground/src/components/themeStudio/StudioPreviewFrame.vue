<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from "vue"
import {
  isStudioComponent,
  STUDIO_PREVIEW_ESCAPE,
  STUDIO_PREVIEW_PICK,
  STUDIO_PREVIEW_QUERY,
  STUDIO_PREVIEW_READY,
  STUDIO_PREVIEW_UPDATE,
  type StudioPickedComponent,
  type StudioPreviewProps
} from "./previewProtocol"

const props = defineProps<StudioPreviewProps>()
const emit = defineEmits<{
  pick: [payload: StudioPickedComponent]
  escape: []
}>()
const iframe = ref<HTMLIFrameElement | null>(null)

function send() {
  if (!iframe.value?.contentWindow) return
  const { theme, scheme, scene, components, tokens, inspect, lang } = props
  // Vue's prop objects may contain reactive proxies; only send plain data to the frame.
  const payload = JSON.parse(
    JSON.stringify({
      type: STUDIO_PREVIEW_UPDATE,
      theme,
      scheme,
      scene,
      components,
      tokens,
      inspect,
      lang
    })
  )
  iframe.value.contentWindow.postMessage(payload, window.location.origin)
}

function receive(event: MessageEvent) {
  if (event.origin !== window.location.origin || event.source !== iframe.value?.contentWindow)
    return
  if (event.data?.type === STUDIO_PREVIEW_READY) send()
  if (event.data?.type === STUDIO_PREVIEW_ESCAPE) emit("escape")
  if (
    props.inspect &&
    event.data?.type === STUDIO_PREVIEW_PICK &&
    isStudioComponent(event.data.component)
  ) {
    emit("pick", {
      component: event.data.component,
      width: Number(event.data.width ?? 0),
      height: Number(event.data.height ?? 0),
      radius: String(event.data.radius ?? "0px"),
      fontSize: String(event.data.fontSize ?? "14px"),
      background: String(event.data.background ?? "transparent"),
      color: String(event.data.color ?? ""),
      borderColor: String(event.data.borderColor ?? "transparent")
    })
  }
}

watch(props, send, { deep: true, flush: "post" })
onMounted(() => window.addEventListener("message", receive))
onUnmounted(() => window.removeEventListener("message", receive))
</script>

<template>
  <iframe
    ref="iframe"
    :src="'?' + STUDIO_PREVIEW_QUERY + '=1'"
    :title="props.label || (props.lang === 'ru' ? 'Предпросмотр темы' : 'Theme preview')"
    data-testid="studio-preview-frame"
    class="studio-preview-frame"
    @load="send"
  />
</template>

<style scoped>
.studio-preview-frame {
  display: block;
  width: 100%;
  height: 100%;
  min-height: 30rem;
  border: 0;
  color-scheme: normal;
}
</style>
