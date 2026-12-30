<script setup lang="ts">
import { computed } from "vue"
import TactScrollBlock from "../components/ui/TactScrollBlock.vue"
import TactStatusBadge from "../components/ui/TactStatusBadge.vue"
import TactTabStrip from "../components/ui/TactTabStrip.vue"
import { useAddonConfig } from "../composables/useAddonConfig"
import translations from "./messages.json"

interface DiffLine {
  type: "same" | "add" | "remove"
  text: string
  oldNum?: number
  newNum?: number
}

interface SplitRow {
  left?: DiffLine
  right?: DiffLine
}

const props = withDefaults(
  defineProps<{
    before: string
    after: string
    filename?: string
    showLineNumbers?: boolean
    showModeToggle?: boolean
  }>(),
  {
    filename: undefined,
    showLineNumbers: true,
    showModeToggle: true
  }
)

const { messages } = useAddonConfig("code", translations)
const modeOptions = computed(() => [
  { value: "split", label: messages.value.code?.split ?? "Split" },
  { value: "unified", label: messages.value.code?.unified ?? "Unified" }
])
const mode = defineModel<"split" | "unified">("mode", { default: "split" })

const computeDiff = (beforeText: string, afterText: string): DiffLine[] => {
  const a = beforeText.split("\n")
  const b = afterText.split("\n")
  const m = a.length
  const n = b.length
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array<number>(n + 1).fill(0))

  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      dp[i]![j] = a[i] === b[j] ? dp[i + 1]![j + 1]! + 1 : Math.max(dp[i + 1]![j]!, dp[i]![j + 1]!)
    }
  }

  const lines: DiffLine[] = []
  let i = 0
  let j = 0
  while (i < m && j < n) {
    if (a[i] === b[j]) {
      lines.push({ type: "same", text: a[i]!, oldNum: i + 1, newNum: j + 1 })
      i++
      j++
    } else if (dp[i + 1]![j]! >= dp[i]![j + 1]!) {
      lines.push({ type: "remove", text: a[i]!, oldNum: i + 1 })
      i++
    } else {
      lines.push({ type: "add", text: b[j]!, newNum: j + 1 })
      j++
    }
  }
  while (i < m) {
    lines.push({ type: "remove", text: a[i]!, oldNum: i + 1 })
    i++
  }
  while (j < n) {
    lines.push({ type: "add", text: b[j]!, newNum: j + 1 })
    j++
  }
  return lines
}

const diffLines = computed(() => computeDiff(props.before, props.after))

const stats = computed(() => {
  let added = 0
  let removed = 0
  for (const line of diffLines.value) {
    if (line.type === "add") added++
    else if (line.type === "remove") removed++
  }
  return { added, removed }
})

const splitRows = computed<SplitRow[]>(() => {
  const rows: SplitRow[] = []
  const lines = diffLines.value
  let i = 0
  while (i < lines.length) {
    const line = lines[i]!
    if (line.type === "same") {
      rows.push({ left: line, right: line })
      i++
      continue
    }
    const removed: DiffLine[] = []
    const added: DiffLine[] = []
    while (i < lines.length && lines[i]!.type === "remove") {
      removed.push(lines[i]!)
      i++
    }
    while (i < lines.length && lines[i]!.type === "add") {
      added.push(lines[i]!)
      i++
    }
    const maxLen = Math.max(removed.length, added.length)
    for (let k = 0; k < maxLen; k++) {
      rows.push({ left: removed[k], right: added[k] })
    }
  }
  return rows
})

const handleModeChange = (next: string) => {
  if (next === "split" || next === "unified") mode.value = next
}
</script>

<template>
  <div
    class="border-border-200 bg-surface w-full min-w-0 overflow-hidden rounded-(--ui-card-radius) border"
  >
    <div
      class="border-border-200 bg-surface-50 flex flex-wrap items-center justify-between gap-2 border-b px-3 py-1.5"
    >
      <div class="flex min-w-0 items-center gap-2">
        <span
          v-if="props.filename"
          class="text-fg truncate font-mono text-xs font-medium"
        >
          {{ props.filename }}
        </span>
        <tact-status-badge
          size="xxs"
          color="success"
          variant="soft"
          :label="`+${stats.added}`"
        />
        <tact-status-badge
          size="xxs"
          color="danger"
          variant="soft"
          :label="`-${stats.removed}`"
        />
      </div>

      <tact-tab-strip
        v-if="props.showModeToggle"
        size="sm"
        :model-value="mode"
        :options="modeOptions"
        @update:model-value="handleModeChange"
      />
    </div>

    <tact-scroll-block
      orientation="both"
      type="hover"
      class="max-h-96"
    >
      <div
        v-if="mode === 'unified'"
        class="w-max min-w-full font-mono text-xs leading-6"
      >
        <div
          v-for="(line, idx) in diffLines"
          :key="idx"
          class="flex items-stretch px-2"
          :class="
            line.type === 'add'
              ? 'bg-success-light text-fg'
              : line.type === 'remove'
                ? 'bg-danger-light text-fg'
                : 'text-fg-700'
          "
        >
          <template v-if="props.showLineNumbers">
            <span class="text-fg-500 w-7 shrink-0 pe-2 text-end select-none tabular-nums">
              {{ line.oldNum ?? "" }}
            </span>
            <span class="text-fg-500 w-7 shrink-0 pe-2 text-end select-none tabular-nums">
              {{ line.newNum ?? "" }}
            </span>
          </template>
          <span
            class="w-4 shrink-0 text-center font-semibold select-none"
            :class="
              line.type === 'add'
                ? 'text-success-ink'
                : line.type === 'remove'
                  ? 'text-danger-ink'
                  : 'text-fg-500'
            "
          >
            {{ line.type === "add" ? "+" : line.type === "remove" ? "-" : " " }}
          </span>
          <span class="whitespace-pre">{{ line.text }}</span>
        </div>
      </div>

      <div
        v-else
        class="grid min-w-[540px] grid-cols-2 font-mono text-xs leading-6"
      >
        <template
          v-for="(row, idx) in splitRows"
          :key="idx"
        >
          <div
            class="border-border-100 flex min-w-0 items-stretch border-e px-2"
            :class="
              row.left?.type === 'remove'
                ? 'bg-danger-light text-fg'
                : row.left
                  ? 'text-fg-700'
                  : 'bg-surface-50/60'
            "
          >
            <span
              v-if="props.showLineNumbers"
              class="text-fg-500 w-7 shrink-0 pe-2 text-end select-none tabular-nums"
            >
              {{ row.left?.oldNum ?? "" }}
            </span>
            <span
              class="w-4 shrink-0 text-center font-semibold select-none"
              :class="row.left?.type === 'remove' ? 'text-danger-ink' : 'text-fg-500'"
            >
              {{ row.left?.type === "remove" ? "-" : " " }}
            </span>
            <span class="min-w-0 wrap-anywhere whitespace-pre-wrap">
              {{ row.left?.text ?? "" }}
            </span>
          </div>

          <div
            class="flex min-w-0 items-stretch px-2"
            :class="
              row.right?.type === 'add'
                ? 'bg-success-light text-fg'
                : row.right
                  ? 'text-fg-700'
                  : 'bg-surface-50/60'
            "
          >
            <span
              v-if="props.showLineNumbers"
              class="text-fg-500 w-7 shrink-0 pe-2 text-end select-none tabular-nums"
            >
              {{ row.right?.newNum ?? "" }}
            </span>
            <span
              class="w-4 shrink-0 text-center font-semibold select-none"
              :class="row.right?.type === 'add' ? 'text-success-ink' : 'text-fg-500'"
            >
              {{ row.right?.type === "add" ? "+" : " " }}
            </span>
            <span class="min-w-0 wrap-anywhere whitespace-pre-wrap">
              {{ row.right?.text ?? "" }}
            </span>
          </div>
        </template>
      </div>
    </tact-scroll-block>
  </div>
</template>
