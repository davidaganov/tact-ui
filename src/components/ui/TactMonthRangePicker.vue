<script setup lang="ts">
import { computed, ref, watch } from "vue"
import { CalendarDays } from "@lucide/vue"
import { useFormControl } from "../../composables/useFormControl"
import { useUiKitConfig } from "../../composables/useUiKitConfig"
import { cn } from "../../lib/cn"
import TactButton from "./TactButton.vue"
import TactIcon from "./TactIcon.vue"
import TactMonthPicker from "./TactMonthPicker.vue"
import TactPopover from "./TactPopover.vue"

interface MonthPreset {
  key: string
  label: string
  start: number
  end: number
}

const props = withDefaults(
  defineProps<{
    disabled?: boolean
    side?: "top" | "right" | "bottom" | "left"
    align?: "start" | "center" | "end"
    showPresets?: boolean
    triggerClass?: string
  }>(),
  {
    disabled: false,
    side: "bottom",
    align: "end",
    showPresets: true,
    triggerClass: undefined
  }
)

const startMonth = defineModel<number>("startMonth", { default: 1 })
const endMonth = defineModel<number>("endMonth", { default: 12 })

const emit = defineEmits<{
  change: [range: { startMonth: number; endMonth: number }]
}>()

const { locale, messages } = useUiKitConfig()
const open = ref(false)
const selectingEnd = ref(false)
const draftStart = ref(startMonth.value)
const draftEnd = ref(endMonth.value)

const currentMonthNumber = new Date().getMonth() + 1

const monthNamesShort = computed(() => {
  const fmt = new Intl.DateTimeFormat(locale.value.code, { month: "short" })
  return Array.from({ length: 12 }, (_, i) => {
    const raw = fmt.format(new Date(2024, i, 1)).replace(/\.$/, "")
    return raw.charAt(0).toUpperCase() + raw.slice(1)
  })
})

const monthNamesFull = computed(() => {
  const fmt = new Intl.DateTimeFormat(locale.value.code, { month: "long" })
  return Array.from({ length: 12 }, (_, i) => {
    const raw = fmt.format(new Date(2024, i, 1))
    return raw.charAt(0).toUpperCase() + raw.slice(1)
  })
})

const presets = computed<MonthPreset[]>(() => [
  { key: "all", label: "1–12", start: 1, end: 12 },
  { key: "ytd", label: "YTD", start: 1, end: currentMonthNumber },
  { key: "q1", label: "Q1", start: 1, end: 3 },
  { key: "q2", label: "Q2", start: 4, end: 6 },
  { key: "q3", label: "Q3", start: 7, end: 9 },
  { key: "q4", label: "Q4", start: 10, end: 12 },
  { key: "h1", label: "H1", start: 1, end: 6 },
  { key: "h2", label: "H2", start: 7, end: 12 }
])

const normalizedDraft = computed(() => ({
  start: Math.min(draftStart.value, draftEnd.value),
  end: Math.max(draftStart.value, draftEnd.value)
}))

const headerLabel = computed(() => {
  const { start, end } = normalizedDraft.value
  const s = monthNamesFull.value[start - 1] ?? ""
  const e = monthNamesFull.value[end - 1] ?? ""
  return start === end ? s : `${s} – ${e}`
})

const triggerLabel = computed(() => {
  const s = Math.min(startMonth.value, endMonth.value)
  const e = Math.max(startMonth.value, endMonth.value)
  const startShort = monthNamesShort.value[s - 1] ?? String(s)
  const endShort = monthNamesShort.value[e - 1] ?? String(e)
  return s === e ? startShort : `${startShort} – ${endShort}`
})

const commitRange = (start: number, end: number) => {
  const s = Math.min(start, end)
  const e = Math.max(start, end)
  startMonth.value = s
  endMonth.value = e
  emit("change", { startMonth: s, endMonth: e })
  open.value = false
}

const handleMonthClick = (month: number) => {
  if (!selectingEnd.value) {
    draftStart.value = month
    draftEnd.value = month
    selectingEnd.value = true
    return
  }
  draftEnd.value = month
  selectingEnd.value = false
  commitRange(draftStart.value, draftEnd.value)
}

const handlePresetClick = (preset: MonthPreset) => {
  draftStart.value = preset.start
  draftEnd.value = preset.end
  selectingEnd.value = false
  commitRange(preset.start, preset.end)
}

watch(open, (isOpen) => {
  if (isOpen) {
    draftStart.value = startMonth.value
    draftEnd.value = endMonth.value
    selectingEnd.value = false
  }
})
const period = defineModel<{ start: string; end: string }>("period")
const months = computed({
  get: () => period.value ?? { startMonth: startMonth.value, endMonth: endMonth.value },
  set: (value) => {
    if ("start" in value) period.value = value
    else {
      startMonth.value = value.startMonth
      endMonth.value = value.endMonth
    }
  }
})
const { groupAttrs, buttonAttrs } = useFormControl(months)
const updatePeriod = (key: "start" | "end", value: string) => {
  if (!period.value) return
  const next = { ...period.value, [key]: value }
  if (next.start && next.end && next.start > next.end) {
    if (key === "start") next.end = value
    else next.start = value
  }
  period.value = next
}
</script>

<template>
  <div
    v-if="period"
    v-bind="groupAttrs"
    role="group"
    class="flex flex-wrap gap-2"
  >
    <tact-month-picker
      :disabled="props.disabled"
      :label="messages.common.min"
      :model-value="period.start"
      @update:model-value="(value) => updatePeriod('start', value)"
    />
    <tact-month-picker
      :disabled="props.disabled"
      :label="messages.common.max"
      :model-value="period.end"
      @update:model-value="(value) => updatePeriod('end', value)"
    />
  </div>
  <tact-popover
    v-else
    v-model:open="open"
    :side="props.side"
    :align="props.align"
    width="w-72"
    content-class="p-3"
  >
    <template #trigger>
      <tact-button
        v-bind="buttonAttrs"
        type="button"
        color="neutral"
        variant="outline"
        size="sm"
        :disabled="props.disabled"
        :class="cn('gap-1.5 font-mono text-xs aria-invalid:border-danger', props.triggerClass)"
      >
        <tact-icon
          :icon="CalendarDays"
          :size="14"
        />
        <span>{{ triggerLabel }}</span>
      </tact-button>
    </template>

    <div class="space-y-3">
      <div class="text-fg flex items-center justify-between text-xs font-medium">
        <span>{{ headerLabel }}</span>
        <span class="text-fg-500 font-mono tabular-nums">
          {{ normalizedDraft.end - normalizedDraft.start + 1 }}/12
        </span>
      </div>

      <div
        v-if="props.showPresets"
        class="flex flex-wrap gap-1"
      >
        <button
          v-for="preset in presets"
          :key="preset.key"
          type="button"
          class="border-border-200 text-fg-500 hover:bg-surface-hover hover:text-fg cursor-pointer rounded-xs border px-2 py-0.5 font-mono text-[11px] transition-colors"
          :class="
            normalizedDraft.start === preset.start && normalizedDraft.end === preset.end
              ? 'border-primary/40 bg-primary-100 text-fg font-semibold'
              : ''
          "
          :aria-pressed="
            normalizedDraft.start === preset.start && normalizedDraft.end === preset.end
          "
          @click="() => handlePresetClick(preset)"
        >
          {{ preset.label }}
        </button>
      </div>

      <div class="grid grid-cols-3 gap-1">
        <button
          v-for="(label, idx) in monthNamesShort"
          :key="idx"
          type="button"
          class="flex h-(--ui-control-h-sm) cursor-pointer items-center justify-center rounded-sm text-xs font-medium transition-colors"
          :class="
            idx + 1 === normalizedDraft.start || idx + 1 === normalizedDraft.end
              ? 'bg-primary text-(--ui-primary-on) font-semibold'
              : idx + 1 > normalizedDraft.start && idx + 1 < normalizedDraft.end
                ? 'ring-primary/35 bg-primary-100 text-fg font-medium ring-1 ring-inset'
                : 'text-fg-700 hover:bg-surface-hover hover:text-fg'
          "
          :aria-pressed="idx + 1 >= normalizedDraft.start && idx + 1 <= normalizedDraft.end"
          @click="() => handleMonthClick(idx + 1)"
        >
          {{ label }}
        </button>
      </div>
    </div>
  </tact-popover>
</template>
