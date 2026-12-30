<script setup lang="ts" generic="TData extends Record<string, unknown>">
import {
  type ColumnDef,
  columnFilteringFeature,
  createSortedRowModel,
  FlexRender,
  globalFilteringFeature,
  type RowData,
  rowPaginationFeature,
  rowSortingFeature,
  sortFns,
  type TableFeatures,
  tableFeatures,
  useTable
} from "@tanstack/vue-table"
import {
  computed,
  nextTick,
  onBeforeUnmount,
  ref,
  shallowRef,
  toRaw,
  useTemplateRef,
  watch
} from "vue"
import { useResizeObserver } from "@vueuse/core"
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronDown,
  ChevronRight,
  Columns3,
  Download,
  Pin,
  PinOff,
  X
} from "@lucide/vue"
import TactSearchField from "../components/base/filter/TactSearchField.vue"
import TactPagination from "../components/base/TactPagination.vue"
import TactButton from "../components/ui/TactButton.vue"
import TactCheckbox from "../components/ui/TactCheckbox.vue"
import TactPopover from "../components/ui/TactPopover.vue"
import TactStatusBadge from "../components/ui/TactStatusBadge.vue"
import { useAddonConfig } from "../composables/useAddonConfig"
import { formatMessage } from "../lib/formatMessage"
import { buildCsv, downloadCsv } from "./csvExport"
import translations from "./messages.json"

const props = withDefaults(
  defineProps<{
    data: readonly TData[]
    columns: readonly ColumnDef<TableFeatures, TData, unknown>[]
    /** What identifies a record. Without it the selection holds the row objects themselves. */
    rowKey?: (keyof TData & string) | ((row: TData) => string | number)
    pageSize?: number
    searchable?: boolean
    searchPlaceholder?: string
    emptyText?: string
    selectable?: boolean
    expandable?: boolean
    resizable?: boolean
    pinnable?: boolean
    exportable?: boolean
    exportFilename?: string
    virtual?: boolean
    rowHeight?: number
    virtualHeight?: string
  }>(),
  {
    rowKey: undefined,
    pageSize: 10,
    searchable: true,
    searchPlaceholder: undefined,
    emptyText: undefined,
    selectable: true,
    expandable: false,
    resizable: true,
    pinnable: true,
    exportable: true,
    exportFilename: "table-export.csv",
    virtual: false,
    rowHeight: 42,
    virtualHeight: "340px"
  }
)

const { messages } = useAddonConfig("table", translations)
const tableText = computed(() => messages.value.table)
const resolvedSearchPlaceholder = computed(
  () =>
    props.searchPlaceholder ?? tableText.value?.searchPlaceholder ?? messages.value.common.search
)
const resolvedEmptyText = computed(
  () => props.emptyText ?? tableText.value?.emptyText ?? messages.value.common.noResults
)

const emit = defineEmits<{
  "selection-change": [rows: TData[]]
  "export-csv": [csv: string]
}>()

const features = tableFeatures({
  columnFilteringFeature,
  globalFilteringFeature,
  rowSortingFeature,
  rowPaginationFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns
})

const globalFilter = ref("")
const pagination = ref({ pageIndex: 0, pageSize: props.pageSize })
const selectedIds = ref<Record<string, boolean>>({})
const expandedIds = ref<Record<string, boolean>>({})
const hiddenColumns = ref<Record<string, boolean>>({})
const pinnedColumns = ref<Record<string, "left" | "right">>({})
const columnWidths = ref<Record<string, number>>({})
const scrollTop = ref(0)
const scrollContainerRef = ref<HTMLElement | null>(null)
const headerRow = useTemplateRef<HTMLElement>("headerRow")
const headerCells = shallowRef<HTMLElement[]>([])
const headerWidths = ref<Record<string, number>>({})
let resizeCleanup: (() => void) | null = null

// A row number is no identity: it belongs to another record as soon as the data changes
const objectIds = new WeakMap<object, string>()
let lastObjectId = 0
const getRowId = (row: RowData) => {
  const { rowKey } = props
  const key = typeof rowKey === "function" ? rowKey(row as TData) : rowKey && (row as TData)[rowKey]
  if (key !== undefined && key !== null) return String(key)
  const source = toRaw(row) as object
  const id = objectIds.get(source) ?? `row-${++lastObjectId}`
  objectIds.set(source, id)
  return id
}

const table = useTable({
  features,
  getRowId,
  data: computed(() => props.data as readonly RowData[]),
  columns: computed(() => props.columns as readonly ColumnDef<typeof features, RowData, unknown>[]),
  state: {
    get globalFilter() {
      return globalFilter.value
    },
    get pagination() {
      return pagination.value
    }
  },
  onGlobalFilterChange: (updater: string | ((old: string) => string)) => {
    globalFilter.value = typeof updater === "function" ? updater(globalFilter.value) : updater
    pagination.value = { ...pagination.value, pageIndex: 0 }
  },
  onPaginationChange: (
    updater:
      | { pageIndex: number; pageSize: number }
      | ((old: { pageIndex: number; pageSize: number }) => { pageIndex: number; pageSize: number })
  ) => {
    pagination.value = typeof updater === "function" ? updater(pagination.value) : updater
  }
})

const allColumns = computed(() => table.getAllColumns())

const visibleColumnIds = computed(() => {
  const ids = allColumns.value.map((col) => col.id).filter((id) => !hiddenColumns.value[id])
  const left = ids.filter((id) => pinnedColumns.value[id] === "left")
  const center = ids.filter((id) => !pinnedColumns.value[id])
  const right = ids.filter((id) => pinnedColumns.value[id] === "right")
  return [...left, ...center, ...right]
})

const visibleColumnSet = computed(() => new Set(visibleColumnIds.value))

const orderedHeaders = computed(() => {
  const headerMap = new Map(
    (table.getHeaderGroups()[0]?.headers ?? []).map((h) => [h.column.id, h])
  )
  return visibleColumnIds.value
    .map((id) => headerMap.get(id))
    .filter((h): h is NonNullable<typeof h> => Boolean(h))
})

const sortedRows = computed(() => table.getRowModel().rows)

const filteredRows = computed(() => {
  const q = globalFilter.value.trim().toLowerCase()
  if (!q) return sortedRows.value
  return sortedRows.value.filter((row) =>
    row.getAllCells().some((cell) =>
      String(cell.getValue() ?? "")
        .toLowerCase()
        .includes(q)
    )
  )
})

const totalFiltered = computed(() => filteredRows.value.length)
// There may be fewer pages than before
const pageIndex = computed(() =>
  Math.min(
    pagination.value.pageIndex,
    Math.max(0, Math.ceil(totalFiltered.value / pagination.value.pageSize) - 1)
  )
)
const firstOnPage = computed(() => pageIndex.value * pagination.value.pageSize)

const pagedRows = computed(() => {
  if (props.virtual) return filteredRows.value
  return filteredRows.value.slice(firstOnPage.value, firstOnPage.value + pagination.value.pageSize)
})

const virtualSlice = computed(() => {
  if (!props.virtual) {
    return { rows: pagedRows.value, start: firstOnPage.value, topPad: 0, bottomPad: 0 }
  }
  const viewportHeight = Number.parseInt(props.virtualHeight, 10) || 340
  const overscan = 5
  const total = pagedRows.value.length
  const startIndex = Math.max(0, Math.floor(scrollTop.value / props.rowHeight) - overscan)
  const visibleCount = Math.ceil(viewportHeight / props.rowHeight) + overscan * 2
  const endIndex = Math.min(total, startIndex + visibleCount)
  return {
    rows: pagedRows.value.slice(startIndex, endIndex),
    start: startIndex,
    topPad: startIndex * props.rowHeight,
    bottomPad: Math.max(0, (total - endIndex) * props.rowHeight)
  }
})

const displayRows = computed(() => virtualSlice.value.rows)

// A search hides rows, it does not take them out of the selection
const selectedModels = computed(() =>
  table.getCoreRowModel().rows.filter((row) => selectedIds.value[row.id])
)
const selectedRows = computed<TData[]>(() =>
  selectedModels.value.map((row) => row.original as TData)
)

const allVisibleSelected = computed(
  () => pagedRows.value.length > 0 && pagedRows.value.every((row) => selectedIds.value[row.id])
)

const someVisibleSelected = computed(
  () =>
    !allVisibleSelected.value && pagedRows.value.some((row) => Boolean(selectedIds.value[row.id]))
)

const totalColspan = computed(
  () => visibleColumnIds.value.length + (props.selectable ? 1 : 0) + (props.expandable ? 1 : 0)
)

const orderedCells = (row: (typeof displayRows.value)[number]) => {
  const byCol = new Map(row.getAllCells().map((cell) => [cell.column.id, cell]))
  return visibleColumnIds.value
    .map((id) => byCol.get(id))
    .filter((cell): cell is NonNullable<typeof cell> => Boolean(cell))
}

const ariaSort = (column: (typeof allColumns.value)[number]) => {
  if (!column.getCanSort()) return undefined
  const direction = column.getIsSorted()
  if (!direction) return "none"
  return direction === "asc" ? "ascending" : "descending"
}

const columnLabel = (colId: string) => {
  const col = allColumns.value.find((c) => c.id === colId)
  const header = col?.columnDef.header
  return typeof header === "string" ? header : colId
}

// Pinned columns stand next to each other, not on top of each other
const pinOffset = (colId: string, side: "left" | "right") => {
  const pinned = visibleColumnIds.value.filter((id) => pinnedColumns.value[id] === side)
  const index = pinned.indexOf(colId)
  const before = side === "left" ? pinned.slice(0, index) : pinned.slice(index + 1)
  return before.reduce((sum, id) => sum + (headerWidths.value[id] ?? 0), 0)
}

const pinStyle = (colId: string) => {
  const width = columnWidths.value[colId]
  const style: Record<string, string> = {}
  if (width) {
    style.width = `${width}px`
    style.minWidth = `${width}px`
  }
  const side = pinnedColumns.value[colId]
  if (side) {
    style.position = "sticky"
    style[side] = `${pinOffset(colId, side)}px`
    style.zIndex = "2"
  }
  return style
}

const measureHeaders = () => {
  headerWidths.value = Object.fromEntries(
    headerCells.value.map((cell) => [cell.dataset.column!, cell.getBoundingClientRect().width])
  )
}

useResizeObserver(headerCells, measureHeaders)
watch(
  [visibleColumnIds, pinnedColumns],
  async () => {
    await nextTick()
    headerCells.value = Object.keys(pinnedColumns.value).length
      ? Array.from(headerRow.value?.querySelectorAll<HTMLElement>("[data-column]") ?? [])
      : []
    measureHeaders()
  },
  { flush: "post" }
)

watch(globalFilter, () => {
  pagination.value = { ...pagination.value, pageIndex: 0 }
})

watch(
  () => props.pageSize,
  (pageSize) => {
    pagination.value = { pageIndex: 0, pageSize }
  }
)

// Selected records may also disappear together with the data
watch(
  () => selectedModels.value.map((row) => row.id).join("\n"),
  () => emit("selection-change", selectedRows.value)
)

const handleToggleAll = (checked: boolean) => {
  const next = { ...selectedIds.value }
  for (const row of pagedRows.value) {
    if (checked) next[row.id] = true
    else delete next[row.id]
  }
  selectedIds.value = next
}

const handleToggleRow = (rowId: string, checked: boolean) => {
  const next = { ...selectedIds.value }
  if (checked) next[rowId] = true
  else delete next[rowId]
  selectedIds.value = next
}

const handleClearSelection = () => {
  selectedIds.value = {}
}

const handleToggleExpand = (rowId: string) => {
  expandedIds.value = { ...expandedIds.value, [rowId]: !expandedIds.value[rowId] }
}

const handleToggleColumn = (colId: string, visible: boolean) => {
  if (!visible && visibleColumnIds.value.length <= 1) return
  const next = { ...hiddenColumns.value }
  if (visible) delete next[colId]
  else next[colId] = true
  hiddenColumns.value = next
}

const handleTogglePin = (colId: string) => {
  const current = pinnedColumns.value[colId]
  const next = { ...pinnedColumns.value }
  if (!current) next[colId] = "left"
  else if (current === "left") next[colId] = "right"
  else delete next[colId]
  pinnedColumns.value = next
}

const handleStartResize = (event: PointerEvent, colId: string) => {
  const th = (event.currentTarget as HTMLElement | null)?.parentElement
  if (!th) return
  const startX = event.clientX
  const startWidth = th.getBoundingClientRect().width
  const direction = getComputedStyle(th).direction === "rtl" ? -1 : 1

  const onMove = (e: PointerEvent) => {
    const nextWidth = Math.max(84, Math.round(startWidth + (e.clientX - startX) * direction))
    columnWidths.value = { ...columnWidths.value, [colId]: nextWidth }
  }
  const onEnd = () => {
    window.removeEventListener("pointermove", onMove)
    window.removeEventListener("pointerup", onEnd)
    window.removeEventListener("pointercancel", onEnd)
    resizeCleanup = null
  }
  resizeCleanup?.()
  window.addEventListener("pointermove", onMove)
  window.addEventListener("pointerup", onEnd)
  // A finger that starts to scroll ends without `pointerup`
  window.addEventListener("pointercancel", onEnd)
  resizeCleanup = onEnd
}

const handleVirtualScroll = (event: Event) => {
  const el = event.target as HTMLElement | null
  if (el) scrollTop.value = el.scrollTop
}

const handleExportCsv = () => {
  const cols = visibleColumnIds.value
  const headers = cols.map(columnLabel)
  const sourceRows =
    selectedRows.value.length > 0
      ? sortedRows.value.filter((row) => selectedIds.value[row.id])
      : filteredRows.value
  const matrix = sourceRows.map((row) =>
    cols.map((colId) => {
      const cell = row.getAllCells().find((c) => c.column.id === colId)
      return cell ? cell.getValue() : ""
    })
  )
  const csv = buildCsv(headers, matrix)
  emit("export-csv", csv)
  downloadCsv(csv, props.exportFilename)
}

const handlePageChange = (page: number) => {
  pagination.value = { ...pagination.value, pageIndex: page - 1 }
}

onBeforeUnmount(() => {
  resizeCleanup?.()
})
</script>

<template>
  <div class="w-full min-w-0 space-y-2.5">
    <div
      v-if="props.searchable || props.pinnable || props.exportable"
      class="flex flex-wrap items-center justify-between gap-2"
    >
      <div
        v-if="props.searchable"
        class="w-full max-w-xs"
      >
        <tact-search-field
          v-model="globalFilter"
          size="sm"
          :placeholder="resolvedSearchPlaceholder"
        />
      </div>

      <div class="ms-auto flex items-center gap-1.5">
        <tact-popover v-if="props.pinnable">
          <template #trigger>
            <tact-button
              size="sm"
              color="neutral"
              variant="outline"
              :prepend-icon="Columns3"
            >
              {{ tableText?.columns ?? "Columns" }}
            </tact-button>
          </template>

          <div class="w-56 space-y-1 p-1">
            <div
              v-for="col in allColumns"
              :key="col.id"
              class="flex items-center justify-between gap-2 rounded-(--ui-radius-sm) px-1.5 py-1 hover:bg-surface-50"
            >
              <tact-checkbox
                :model-value="visibleColumnSet.has(col.id)"
                :label="columnLabel(col.id)"
                @update:model-value="(val) => handleToggleColumn(col.id, Boolean(val))"
              />
              <tact-button
                size="xs"
                :color="pinnedColumns[col.id] ? 'primary' : 'neutral'"
                :variant="pinnedColumns[col.id] ? 'soft' : 'ghost'"
                :icon="pinnedColumns[col.id] ? Pin : PinOff"
                :aria-label="
                  formatMessage(tableText?.pin ?? 'Pin {column}', { column: columnLabel(col.id) })
                "
                :title="
                  pinnedColumns[col.id] === 'left'
                    ? (tableText?.pinnedLeft ?? 'Pinned left')
                    : pinnedColumns[col.id] === 'right'
                      ? (tableText?.pinnedRight ?? 'Pinned right')
                      : formatMessage(tableText?.pin ?? 'Pin {column}', {
                          column: columnLabel(col.id)
                        })
                "
                @click="() => handleTogglePin(col.id)"
              />
            </div>
          </div>
        </tact-popover>

        <tact-button
          v-if="props.exportable"
          size="sm"
          color="neutral"
          variant="outline"
          :prepend-icon="Download"
          @click="handleExportCsv"
        >
          {{ tableText?.exportCsv ?? "CSV" }}
        </tact-button>
      </div>
    </div>

    <div
      v-if="props.selectable && selectedRows.length > 0"
      role="status"
      class="border-primary/30 bg-primary-50/70 flex flex-wrap items-center justify-between gap-2 rounded-(--ui-radius-md) border px-3 py-1.5"
    >
      <div class="flex items-center gap-2">
        <tact-status-badge
          size="xs"
          color="primary"
          variant="solid"
          :label="
            formatMessage(tableText?.selected ?? '{count} selected', { count: selectedRows.length })
          "
        />
        <slot
          name="bulk-actions"
          :selected="selectedRows"
          :clear="handleClearSelection"
        />
      </div>

      <div class="flex items-center gap-1">
        <tact-button
          v-if="props.exportable"
          size="xs"
          color="neutral"
          variant="outline"
          :prepend-icon="Download"
          @click="handleExportCsv"
        >
          {{ tableText?.exportSelected ?? "Export selected" }}
        </tact-button>
        <tact-button
          size="xs"
          color="neutral"
          variant="ghost"
          :icon="X"
          :aria-label="tableText?.clearSelection ?? 'Clear selection'"
          :title="tableText?.clearSelection ?? 'Clear selection'"
          @click="handleClearSelection"
        />
      </div>
    </div>

    <div
      ref="scrollContainerRef"
      class="border-border-200 bg-surface overflow-auto rounded-(--ui-card-radius) border"
      :style="props.virtual ? { maxHeight: props.virtualHeight } : undefined"
      @scroll="handleVirtualScroll"
    >
      <table class="w-full border-collapse text-start text-sm">
        <thead class="border-border-200 bg-surface-50 sticky top-0 z-10 border-b">
          <tr ref="headerRow">
            <th
              v-if="props.expandable"
              class="w-9 px-2 py-2.5"
              :aria-label="tableText?.details ?? 'Details'"
            />
            <th
              v-if="props.selectable"
              class="w-10 px-3 py-2.5"
            >
              <tact-checkbox
                :model-value="allVisibleSelected"
                :indeterminate="someVisibleSelected"
                :aria-label="tableText?.selectAll ?? 'Select all rows'"
                @update:model-value="(val) => handleToggleAll(Boolean(val))"
              />
            </th>
            <th
              v-for="header in orderedHeaders"
              :key="header.id"
              :data-column="header.column.id"
              :aria-sort="ariaSort(header.column)"
              :style="pinStyle(header.column.id)"
              class="text-fg-700 bg-surface-50 relative px-4 py-2.5 text-start text-xs font-semibold whitespace-nowrap"
              :class="
                pinnedColumns[header.column.id] === 'left'
                  ? 'border-border-200 border-e'
                  : pinnedColumns[header.column.id] === 'right'
                    ? 'border-border-200 border-s'
                    : ''
              "
            >
              <div class="flex items-center gap-1.5">
                <button
                  v-if="header.column.getCanSort()"
                  type="button"
                  class="hover:text-fg-900 inline-flex cursor-pointer items-center gap-1.5 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary focus-visible:outline-none"
                  @click="header.column.getToggleSortingHandler()?.($event)"
                >
                  <flex-render
                    :render="header.column.columnDef.header"
                    :props="header.getContext()"
                  />
                  <arrow-up
                    v-if="header.column.getIsSorted() === 'asc'"
                    class="size-3.5"
                    aria-hidden="true"
                  />
                  <arrow-down
                    v-else-if="header.column.getIsSorted() === 'desc'"
                    class="size-3.5"
                    aria-hidden="true"
                  />
                  <arrow-up-down
                    v-else
                    class="text-fg-400 size-3.5"
                    aria-hidden="true"
                  />
                </button>
                <flex-render
                  v-else-if="!header.isPlaceholder"
                  :render="header.column.columnDef.header"
                  :props="header.getContext()"
                />
                <pin
                  v-if="pinnedColumns[header.column.id]"
                  class="text-primary size-3 shrink-0"
                  aria-hidden="true"
                />
              </div>

              <span
                v-if="props.resizable"
                aria-hidden="true"
                class="hover:bg-primary/50 absolute top-1 bottom-1 end-0 w-1 touch-none cursor-col-resize rounded-full transition-colors"
                @pointerdown.stop.prevent="(event) => handleStartResize(event, header.column.id)"
              />
            </th>
          </tr>
        </thead>

        <tbody class="divide-border-100 divide-y">
          <tr
            v-if="virtualSlice.topPad > 0"
            aria-hidden="true"
          >
            <td
              :colspan="totalColspan"
              :style="{ height: `${virtualSlice.topPad}px`, padding: 0 }"
            />
          </tr>

          <template
            v-for="(row, index) in displayRows"
            :key="row.id"
          >
            <tr
              class="hover:bg-surface-50/80 transition-colors"
              :class="selectedIds[row.id] ? 'bg-primary-50/35' : ''"
              :style="props.virtual ? { height: `${props.rowHeight}px` } : undefined"
            >
              <td
                v-if="props.expandable"
                class="px-2 py-2"
              >
                <tact-button
                  size="xs"
                  color="neutral"
                  variant="ghost"
                  :icon="expandedIds[row.id] ? ChevronDown : ChevronRight"
                  :aria-expanded="Boolean(expandedIds[row.id])"
                  :aria-label="tableText?.toggleDetails ?? 'Toggle row details'"
                  :title="tableText?.toggleDetails ?? 'Toggle row details'"
                  @click="() => handleToggleExpand(row.id)"
                />
              </td>
              <td
                v-if="props.selectable"
                class="px-3 py-2"
              >
                <tact-checkbox
                  :model-value="Boolean(selectedIds[row.id])"
                  :aria-label="
                    formatMessage(tableText?.selectRow ?? 'Select row {index}', {
                      index: virtualSlice.start + index + 1
                    })
                  "
                  @update:model-value="(val) => handleToggleRow(row.id, Boolean(val))"
                />
              </td>
              <td
                v-for="cell in orderedCells(row)"
                :key="cell.id"
                :style="pinStyle(cell.column.id)"
                class="text-fg bg-surface px-4 py-2.5 whitespace-nowrap"
                :class="
                  pinnedColumns[cell.column.id] === 'left'
                    ? 'border-border-100 border-e'
                    : pinnedColumns[cell.column.id] === 'right'
                      ? 'border-border-100 border-s'
                      : ''
                "
              >
                <flex-render
                  :render="cell.column.columnDef.cell"
                  :props="cell.getContext()"
                />
              </td>
            </tr>

            <tr
              v-if="props.expandable && expandedIds[row.id]"
              class="bg-surface-50/70"
            >
              <td
                :colspan="totalColspan"
                class="px-4 py-3 text-xs"
              >
                <slot
                  name="expanded"
                  :row="row.original as TData"
                >
                  <dl class="flex flex-wrap gap-x-6 gap-y-1.5">
                    <div
                      v-for="[key, val] in Object.entries(row.original as Record<string, unknown>)"
                      :key="key"
                      class="flex items-center gap-1.5"
                    >
                      <dt class="text-fg-500 font-medium capitalize">{{ key }}:</dt>
                      <dd class="text-fg">{{ String(val ?? "—") }}</dd>
                    </div>
                  </dl>
                </slot>
              </td>
            </tr>
          </template>

          <tr
            v-if="virtualSlice.bottomPad > 0"
            aria-hidden="true"
          >
            <td
              :colspan="totalColspan"
              :style="{ height: `${virtualSlice.bottomPad}px`, padding: 0 }"
            />
          </tr>

          <tr v-if="!displayRows.length">
            <td
              :colspan="totalColspan"
              class="text-fg-500 px-4 py-8 text-center text-sm"
            >
              {{ resolvedEmptyText }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div
      v-if="!props.virtual && totalFiltered > pagination.pageSize"
      class="w-full"
    >
      <tact-pagination
        :page="pageIndex + 1"
        :page-size="pagination.pageSize"
        :total="totalFiltered"
        @update:page="handlePageChange"
      />
    </div>
  </div>
</template>
