<script setup lang="ts">
import { computed, type HTMLAttributes, useAttrs } from "vue"
import { Search, X } from "@lucide/vue"
import { useUiKitConfig } from "../../../composables/useUiKitConfig"
import { cn } from "../../../lib/cn"
import UiIcon from "../../ui/UiIcon.vue"
import UiInput from "../../ui/UiInput.vue"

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

const inputClasses = computed(() => cn("pr-8 pl-9", heightClass.value))

const handleClear = () => {
  model.value = ""
}
</script>

<template>
  <div
    class="relative flex items-center pr-0.5"
    :style="{ maxWidth: props.maxWidth }"
  >
    <ui-icon
      class="text-fg-500 pointer-events-none absolute left-3"
      :icon="Search"
      :size="16"
    />

    <ui-input
      v-model="model"
      :class="inputClasses"
      :aria-label="resolvedPlaceholder"
      :placeholder="resolvedPlaceholder"
      :size="props.size"
    />

    <button
      v-if="model"
      type="button"
      class="text-fg-500 hover:text-fg absolute right-2 flex cursor-pointer items-center justify-center rounded-full p-0.5 transition-colors"
      :aria-label="messages.common.clear"
      @click="handleClear"
    >
      <ui-icon
        :icon="X"
        :size="14"
      />
    </button>
  </div>
</template>
