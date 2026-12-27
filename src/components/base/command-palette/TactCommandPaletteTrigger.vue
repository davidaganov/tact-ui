<script setup lang="ts">
import { onMounted, ref } from "vue"
import { Search } from "@lucide/vue"
import TactButton from "../../ui/TactButton.vue"
import TactIcon from "../../ui/TactIcon.vue"

const props = defineProps<{
  placeholder: string
  title: string
  mobileLabel: string
  testId?: string
  mobileTestId?: string
}>()

const emit = defineEmits<{
  open: []
}>()

const shortcutLabel = ref("Ctrl K")

const handleOpen = () => {
  emit("open")
}

onMounted(() => {
  const uaData = (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData
  const platform = uaData?.platform || navigator.platform || navigator.userAgent
  if (/mac|iphone|ipad|ipod/i.test(platform)) {
    shortcutLabel.value = "⌘K"
  }
})
</script>

<template>
  <div class="flex items-center">
    <button
      type="button"
      class="group hidden h-(--ui-control-h-sm) w-44 max-w-full cursor-pointer items-center justify-between gap-2 rounded-(--ui-input-radius) border border-border-200 bg-surface-100 px-2.5 text-xs text-fg-500 transition-all hover:border-primary-300 hover:bg-surface-200 hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:flex md:w-52 lg:w-60"
      :data-testid="props.testId"
      @click="handleOpen"
    >
      <div class="flex min-w-0 items-center gap-2">
        <tact-icon
          class="shrink-0 text-fg-400 transition-colors group-hover:text-fg"
          :icon="Search"
          :size="14"
        />
        <span class="truncate text-fg-500 transition-colors group-hover:text-fg">
          {{ props.placeholder }}
        </span>
      </div>

      <kbd
        class="shrink-0 rounded border border-border-200 bg-surface px-1.5 py-0.5 font-mono text-[10px] font-medium text-fg-500 shadow-xs"
      >
        {{ shortcutLabel }}
      </kbd>
    </button>

    <tact-button
      variant="ghost"
      size="sm"
      class="size-(--ui-control-h-sm) overflow-hidden sm:hidden"
      icon
      :title="props.title"
      :aria-label="props.mobileLabel"
      :prepend-icon="Search"
      :data-testid="props.mobileTestId"
      @click="handleOpen"
    />
  </div>
</template>
