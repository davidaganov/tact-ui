<script setup lang="ts">
import { computed, ref, useId, useTemplateRef } from "vue"
import { ArrowUpRight, Check, Copy, Moon, Palette, Play, Sun } from "@lucide/vue"
import { TactButton } from "../../../src"
import { TactTour, type TourStep } from "../../../src/tour"
import { usePlaygroundI18n } from "../i18n"

const props = defineProps<{ options: Record<string, unknown> }>()
const { lang } = usePlaygroundI18n()
const ru = computed(() => lang.value === "ru")
const id = "tour-" + useId()
const tour = useTemplateRef("tour")
const off = ref(false)
const dark = ref(false)
const tab = ref(0)
const copied = ref(false)
function toggleTheme() {
  dark.value = !dark.value
  copied.value = false
}
const copy = async () => {
  await navigator.clipboard.writeText(JSON.stringify({ dark: dark.value }))
  copied.value = true
}
const launch = () => {
  if (off.value) tour.value?.setDisabled(false)
  void tour.value?.start()
}
const steps = computed<TourStep[]>(() => [
  {
    id: "theme",
    target: "#" + id + "-theme",
    title: ru.value ? "Смените тему" : "Change the theme",
    description: ru.value
      ? "Нажмите на переключатель, чтобы увидеть карточку в другой теме."
      : "Use the switch to see the card in a different theme.",
    interactive: true,
    advanceOnClick: true
  },
  {
    id: "preview",
    target: "#" + id + "-preview",
    title: ru.value ? "Предпросмотр" : "Preview",
    description: ru.value
      ? "Проверьте контраст текста и читаемость графика."
      : "Check the chart and text contrast before you share."
  },
  {
    id: "export",
    target: "#" + id + "-export",
    title: ru.value ? "Сохраните тему" : "Export your theme",
    description: ru.value
      ? "Скопируйте настройки для своего проекта."
      : "Copy the configuration to use in your project.",
    interactive: true
  }
])
</script>
<template>
  <div
    class="w-full max-w-xl rounded-xl bg-surface border border-border-200 p-4 sm:p-6 shadow-1 space-y-5"
  >
    <header class="flex flex-wrap gap-3 items-center">
      <span class="rounded-md bg-surface-100 p-2"><palette :size="20" /></span>
      <strong class="me-auto text-fg">Theme Studio</strong>
      <tact-button
        size="sm"
        :prepend-icon="Play"
        @click="launch"
      >
        {{ off ? (ru ? "Включить обучение" : "Enable tours") : ru ? "Начать тур" : "Start tour" }}
      </tact-button>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex gap-1 rounded-lg bg-surface-100 p-1">
        <tact-button
          v-for="(label, i) in ru ? ['Обзор', 'Данные'] : ['Overview', 'Data']"
          :key="i"
          size="xs"
          color="neutral"
          :variant="tab === i ? 'outline' : 'ghost'"
          :aria-pressed="tab === i"
          @click="tab = i"
        >
          {{ label }}
        </tact-button>
      </div>
      <tact-button
        :id="id + '-theme'"
        :prepend-icon="dark ? Sun : Moon"
        size="sm"
        variant="outline"
        color="neutral"
        class="rounded-full"
        @click="toggleTheme"
      >
        {{ dark ? (ru ? "Светлая" : "Light") : ru ? "Тёмная" : "Dark" }}
      </tact-button>
    </div>
    <div
      :id="id + '-preview'"
      class="rounded-xl border border-border-200 p-5 transition-colors motion-reduce:transition-none"
      :class="dark ? 'bg-fg text-surface' : 'bg-surface-50 text-fg'"
    >
      <div class="text-sm">{{ ru ? "Посещения за неделю" : "Weekly visits" }}</div>
      <div class="flex items-center gap-3 mt-1">
        <strong class="text-3xl tabular-nums">12 480</strong>
        <span class="inline-flex items-center text-sm">
          <arrow-up-right :size="16" />
          18%
        </span>
      </div>
      <div class="mt-5 flex h-24 gap-2 items-end">
        <div
          v-for="(v, i) in [38, 55, 46, 73, 59, 84, 100]"
          :key="i"
          class="flex-1 text-center text-xs"
        >
          <span v-if="tab">{{ v * 39 }}</span>
          <div
            class="rounded-t-sm bg-primary"
            :style="{
              height: v * (tab ? 0.7 : 0.95) + 'px',
              opacity: i === 6 ? 1 : 0.42 + i * 0.06
            }"
          />
        </div>
      </div>
    </div>
    <footer class="flex justify-end">
      <tact-button
        :id="id + '-export'"
        :prepend-icon="copied ? Check : Copy"
        size="sm"
        color="neutral"
        variant="outline"
        @click="copy"
      >
        {{ copied ? (ru ? "Скопировано" : "Copied") : ru ? "Скопировать тему" : "Copy theme" }}
      </tact-button>
    </footer>
    <tact-tour
      ref="tour"
      v-bind="props.options"
      :tour-id="String(props.options.tourId || 'studio')"
      :steps="steps"
      @disable="off = $event"
    />
  </div>
</template>
