<script setup lang="ts">
import { computed, type HTMLAttributes, useAttrs, useTemplateRef } from "vue"
import { Search, X } from "@lucide/vue"
import { useUiKitConfig } from "../../../composables/useUiKitConfig"
import { cn } from "../../../lib/cn"
import TactIcon from "../../ui/TactIcon.vue"
import TactInput from "../../ui/TactInput.vue"

const props = withDefaults(
  defineProps<{
    placeholder?: string
    maxWidth?: string
    size?: "sm" | "md"
    inputClass?: HTMLAttributes["class"]
  }>(),
  {
    placeholder: undefined,
    maxWidth: undefined,
    size: "md",
    inputClass: undefined
  }
)

const model = defineModel<string>({ default: "" })

const attrs = useAttrs()
const { messages } = useUiKitConfig()

const resolvedPlaceholder = computed(() => props.placeholder ?? messages.value.common.search)

const heightClass = computed(() => {
  if (props.inputClass) return props.inputClass
  const rawClass = attrs.class
  if (typeof rawClass === "string") {
    const match = rawClass.split(/\s+/).find((item) => /^h-\d+(\.\d+)?$/.test(item))
    if (match) return match
  }
  return undefined
})

const inputClasses = computed(() => cn("ps-9 pe-8", heightClass.value))

const input = useTemplateRef("input")
const handleClear = () => {
  model.value = ""
  // The button disappears together with the text
  input.value?.focus()
}
</script>

<template>
  <div
    class="relative flex items-center pe-0.5"
    :style="{ maxWidth: props.maxWidth }"
  >
    <tact-icon
      class="text-fg-500 pointer-events-none absolute start-3 z-1"
      :icon="Search"
      :size="16"
    />

    <tact-input
      ref="input"
      v-model="model"
      :class="inputClasses"
      :aria-label="resolvedPlaceholder"
      :placeholder="resolvedPlaceholder"
      :size="props.size"
    />

    <button
      v-if="model"
      type="button"
      class="text-fg-500 hover:text-fg absolute end-2 flex cursor-pointer items-center justify-center rounded-(--ui-button-radius) focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none p-0.5 transition-colors"
      :aria-label="messages.common.clear"
      @click="handleClear"
    >
      <tact-icon
        :icon="X"
        :size="14"
      />
    </button>
  </div>
</template>
