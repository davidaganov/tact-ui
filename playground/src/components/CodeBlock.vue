<script setup lang="ts">
import { computed, ref } from "vue"
import { Check, Copy } from "@lucide/vue"
import { TactButton, TactScrollBlock, TactTabStrip, useToast } from "../../../src"
import { usePlaygroundI18n } from "../i18n"

export interface CodeBlockTab {
  value: string
  label: string
  code: string
}

const props = withDefaults(
  defineProps<{
    code?: string
    tabs?: readonly CodeBlockTab[]
    label?: string
    compact?: boolean
  }>(),
  {
    code: "",
    tabs: undefined,
    label: undefined,
    compact: false
  }
)

const { t } = usePlaygroundI18n()
const toast = useToast()
const activeTab = defineModel<string>("tab", { default: "" })
const resolvedTab = computed({
  get: () => activeTab.value || props.tabs?.[0]?.value || "default",
  set: (value: string) => {
    activeTab.value = value
  }
})
const copied = ref(false)

const currentCode = computed(() => {
  if (props.tabs?.length) {
    return props.tabs.find((tab) => tab.value === resolvedTab.value)?.code ?? props.tabs[0].code
  }
  return props.code
})

const escapeHtml = (str: string) =>
  str.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")

const highlightVue = (raw: string) => {
  const escaped = escapeHtml(raw)
  return escaped.replace(
    /(&lt;\/?[A-Za-z][\w-]*|\/?&gt;)|(\b(?:import|from|export|const|let|ref|computed|script|setup|lang)\b)|((?::|@|v-|#)[A-Za-z][\w:.-]*)|("[^"]*"|'[^']*')|(\b[a-zA-Z][\w-]*(?==))/g,
    (match, tag, keyword, directive, str, attr) => {
      if (tag) return `<span class="text-primary font-medium">${tag}</span>`
      if (keyword) return `<span class="text-primary font-medium">${keyword}</span>`
      if (directive) return `<span class="text-info">${directive}</span>`
      if (str) return `<span class="text-success">${str}</span>`
      if (attr) return `<span class="text-warning">${attr}</span>`
      return match
    }
  )
}

const highlighted = computed(() => highlightVue(currentCode.value))

const handleCopy = async () => {
  try {
    await navigator.clipboard.writeText(currentCode.value)
    copied.value = true
    toast.success(t.value.components.copied)
    setTimeout(() => {
      copied.value = false
    }, 1500)
  } catch {
    copied.value = false
  }
}
</script>

<template>
  <div class="border-border-200 bg-surface-50 overflow-hidden rounded-lg border">
    <div
      class="border-border-100 bg-surface flex flex-wrap items-center justify-between gap-2 border-b px-3 py-2"
    >
      <tact-tab-strip
        v-if="props.tabs && props.tabs.length > 1"
        v-model="resolvedTab"
        size="sm"
        rounded="sm"
        :options="props.tabs.map((tab) => ({ value: tab.value, label: tab.label }))"
      />
      <span
        v-else
        class="text-fg-500 font-mono text-xs"
      >
        {{ props.label ?? t.components.vueTemplate }}
      </span>

      <tact-button
        size="xs"
        variant="outline"
        color="neutral"
        :prepend-icon="copied ? Check : Copy"
        @click="handleCopy"
      >
        {{ copied ? t.components.copied : t.components.copy }}
      </tact-button>
    </div>

    <tact-scroll-block
      orientation="both"
      max-height="28rem"
      class="w-full"
    >
      <pre
        class="text-fg-800 w-max min-w-full font-mono text-xs leading-6"
        :class="props.compact ? 'px-3.5 py-2.5' : 'p-4'"
        v-html="highlighted"
      />
    </tact-scroll-block>
  </div>
</template>
