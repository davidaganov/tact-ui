<script setup lang="ts">
import { ref } from "vue"
import { TactModal, TactProvider, uiPresets } from "../../../src"
import { TactCodeBlock } from "../../../src/code"
import { TactScheduler } from "../../../src/dates-adv"
import { TactRichEditor } from "../../../src/editor"
import { TactKanbanBoard } from "../../../src/kanban"
import { TactDataGrid } from "../../../src/table"

// Scenarios for `e2e/addons.spec.ts`
const props = defineProps<{ scenario: string }>()

const isOpen = ref(true)
const html = ref('<p>Stored text<img src="x" onerror="window.executed = true"></p>')
const columns = ref([
  {
    id: "todo",
    title: "To do",
    cards: ["One", "Two", "Three", "Four"].map((title) => ({ id: title, title }))
  },
  { id: "done", title: "Done", cards: [{ id: "Five", title: "Five" }] }
])
const events = ref([
  { id: "call", title: "Call", date: "2026-12-29", startHour: 9.5 },
  { id: "review", title: "Review", date: "2026-12-28", startHour: 10 }
])
const rows = Array.from({ length: 5 }, (_, i) => ({
  name: `Customer number ${i}`,
  city: ["Riga", "Oslo", "Bern"][i % 3],
  address: "A long address in the city centre",
  sum: (i * 37) % 100
}))
const gridColumns = ["name", "city", "address", "sum"].map((key) => ({
  accessorKey: key,
  header: key[0]!.toUpperCase() + key.slice(1)
}))
// A color of each kind, on plain and on marked lines
const code = [
  "// Shows a name",
  "const limit = 5",
  "export const Name = (props: { name: string }) => (",
  '  <b class="name">{props.name.replace(/\\s+/g, " ").slice(0, limit)}</b>',
  ")"
]
</script>

<template>
  <div class="p-4">
    <tact-rich-editor
      v-if="props.scenario === 'addon-editor'"
      v-model="html"
    />
    <tact-modal
      v-else-if="props.scenario === 'addon-editor-modal'"
      v-model="isOpen"
      title="Edit the page"
    >
      <tact-rich-editor v-model="html" />
    </tact-modal>
    <template v-else-if="props.scenario === 'addon-kanban'">
      <tact-kanban-board v-model="columns" />
      <output data-testid="order">
        {{ columns.map(({ cards }) => cards.map(({ title }) => title).join(" ")).join(" | ") }}
      </output>
      <div class="h-[120vh]" />
    </template>
    <template v-else-if="props.scenario === 'addon-scheduler'">
      <tact-scheduler
        v-model:events="events"
        date="2026-12-28"
      />
      <output data-testid="call">{{ events[0]?.date }} {{ events[0]?.startHour }}</output>
    </template>
    <div
      v-else-if="props.scenario === 'addon-grid'"
      class="w-96"
    >
      <tact-data-grid
        :data="rows"
        :columns="gridColumns"
      />
    </div>
    <template v-else-if="props.scenario === 'addon-code'">
      <tact-provider
        v-for="(_, preset) in uiPresets"
        :key="preset"
        :preset="preset"
      >
        <tact-code-block
          :code="[...code, ...code].join('\n')"
          lang="tsx"
          :highlight-lines="code.map((_, index) => index + 1)"
        />
      </tact-provider>
    </template>
  </div>
</template>
