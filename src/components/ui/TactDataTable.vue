<script setup lang="ts" generic="T">
import { type Component, computed, useSlots } from "vue"
import { createReusableTemplate } from "@vueuse/core"
import { ArrowDown, ArrowUp, ArrowUpDown } from "@lucide/vue"
import { useAssignedProp } from "../../composables/useAssignedProp"
import { useUiKitConfig } from "../../composables/useUiKitConfig"
import { useUiParts } from "../../composables/useUiParts"
import type {
  DataTableMobileBreakpoint,
  DataTableSort,
  SortDirection,
  TableColumn,
  UiParts
} from "../../types"
import TactEmptyState from "../base/TactEmptyState.vue"
import TactSkeletonLine from "../skeleton/TactSkeletonLine.vue"
import TactTable from "./table/TactTable.vue"
import TactTableBody from "./table/TactTableBody.vue"
import TactTableCell from "./table/TactTableCell.vue"
import TactTableHead from "./table/TactTableHead.vue"
import TactTableHeader from "./table/TactTableHeader.vue"
import TactTableRow from "./table/TactTableRow.vue"
import TactIcon from "./TactIcon.vue"

const [DefineEmptyState, ReuseEmptyState] = createReusableTemplate()

const props = withDefaults(
  defineProps<{
    ui?: UiParts<"DataTable">
    columns: TableColumn[]
    rows: T[]
    rowKey?: string
    loading?: boolean
    skeletonRows?: number
    emptyIcon?: Component
    emptyTitle?: string
    emptyDescription?: string
    sortBy?: string
    sortDirection?: SortDirection
    desktopClickable?: boolean
    tableClass?: string
    mobileBreakpoint?: DataTableMobileBreakpoint
  }>(),
  {
    ui: undefined,
    rowKey: "_id",
    loading: false,
    skeletonRows: 5,
    emptyIcon: undefined,
    emptyTitle: undefined,
    emptyDescription: undefined,
    sortBy: undefined,
    sortDirection: undefined,
    desktopClickable: true,
    tableClass: undefined,
    mobileBreakpoint: "sm"
  }
)

const part = useUiParts("DataTable", props)
const emit = defineEmits<{
  (e: "row-click", row: T): void
  (e: "update:sort", sort: DataTableSort): void
}>()

const slots = useSlots()
const { messages } = useUiKitConfig()

const hasCustomRows = computed(() => Boolean(slots.rows))
const hasCustomMobileRows = computed(() => Boolean(slots["mobile-rows"]))
const skeletonArray = computed(() => Array.from({ length: props.skeletonRows }))
const resolvedEmptyTitle = computed(() => props.emptyTitle ?? messages.value.common.noData)

const desktopWrapperClass = computed(() => {
  if (props.mobileBreakpoint === "lg") return "hidden lg:block"
  if (props.mobileBreakpoint === "md") return "hidden md:block"
  return "hidden sm:block"
})

const mobileWrapperClass = computed(() => {
  if (props.mobileBreakpoint === "lg") return "block lg:hidden"
  if (props.mobileBreakpoint === "md") return "block md:hidden"
  return "block sm:hidden"
})

const readField = (row: T, key: string) => (row as Record<string, unknown>)[key]
const getRowKey = (row: T) => String(readField(row, props.rowKey))

const isAssigned = useAssignedProp()
// Rows look clickable and join the tab order only when the parent reacts to `row-click`
const isRowClickable = () => isAssigned("onRowClick")
const rowTabindex = (isClickable = true) => (isClickable && isRowClickable() ? 0 : undefined)

const ariaSort = (col: TableColumn) => {
  if (!col.sortable) return undefined
  if (props.sortBy !== col.key) return "none"
  return props.sortDirection === "desc" ? "descending" : "ascending"
}

const handleRowClick = (row: T) => {
  emit("row-click", row)
}

const handleDesktopRowClick = (row: T) => {
  if (!props.desktopClickable) return
  emit("row-click", row)
}

const handleSort = (col: TableColumn) => {
  if (!col.sortable) return
  let direction: SortDirection = "asc"
  if (props.sortBy === col.key && props.sortDirection === "asc") {
    direction = "desc"
  }
  emit("update:sort", { sortBy: col.key, sortDirection: direction })
}
</script>

<template>
  <div :class="part('root', 'w-full')">
    <define-empty-state>
      <tact-empty-state
        :icon="props.emptyIcon"
        :title="resolvedEmptyTitle"
        :description="props.emptyDescription"
      >
        <template
          v-if="slots['empty-action']"
          #action
        >
          <slot name="empty-action" />
        </template>
      </tact-empty-state>
    </define-empty-state>

    <div :class="desktopWrapperClass">
      <tact-table :class="part('table', props.tableClass)">
        <tact-table-header>
          <tact-table-row class="hover:bg-surface-50">
            <tact-table-head
              v-for="col in props.columns"
              :key="col.key"
              :style="col.width ? { width: col.width } : undefined"
              :aria-sort="ariaSort(col)"
              :class="
                part(
                  'head',
                  col.align === 'right' && 'text-end',
                  col.align === 'center' && 'text-center',
                  col.sortable && 'hover:text-fg cursor-pointer select-none'
                )
              "
              @click="() => handleSort(col)"
            >
              <component
                :is="col.sortable ? 'button' : 'div'"
                :type="col.sortable ? 'button' : undefined"
                class="focus-visible:ring-primary flex w-full cursor-[inherit] items-center gap-1.5 rounded-xs leading-[1.1] outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
                :class="{
                  'justify-end': col.align === 'right',
                  'justify-center': col.align === 'center'
                }"
              >
                <span class="first-letter:uppercase">{{ col.label }}</span>
                <span
                  v-if="col.sortable"
                  class="text-fg-400"
                >
                  <tact-icon
                    v-if="props.sortBy === col.key"
                    :icon="props.sortDirection === 'asc' ? ArrowUp : ArrowDown"
                    :size="14"
                  />
                  <tact-icon
                    v-else
                    class="opacity-40"
                    :icon="ArrowUpDown"
                    :size="14"
                  />
                </span>
              </component>
            </tact-table-head>
          </tact-table-row>
        </tact-table-header>

        <tact-table-body v-if="props.loading">
          <tact-table-row
            v-for="(_, rowIdx) in skeletonArray"
            :key="rowIdx"
            class="hover:bg-transparent"
          >
            <tact-table-cell
              v-for="col in props.columns"
              :key="col.key"
            >
              <tact-skeleton-line
                class="h-4"
                :class="col.key === 'actions' ? 'ms-auto w-full max-w-15' : 'w-[70%]'"
              />
            </tact-table-cell>
          </tact-table-row>
        </tact-table-body>

        <tact-table-body v-else-if="props.rows.length === 0">
          <tact-table-row class="hover:bg-transparent">
            <tact-table-cell :colspan="props.columns.length">
              <reuse-empty-state />
            </tact-table-cell>
          </tact-table-row>
        </tact-table-body>

        <slot
          v-else-if="hasCustomRows"
          name="rows"
        />

        <tact-table-body v-else>
          <tact-table-row
            v-for="row in props.rows"
            :key="getRowKey(row)"
            :class="
              part(
                'row',
                'group focus-visible:outline-primary focus-visible:outline-2 focus-visible:-outline-offset-2',
                props.desktopClickable && isRowClickable() && 'cursor-pointer'
              )
            "
            :tabindex="rowTabindex(props.desktopClickable)"
            @click="() => handleDesktopRowClick(row)"
            @keydown.enter.self="() => handleDesktopRowClick(row)"
          >
            <tact-table-cell
              v-for="col in props.columns"
              :key="col.key"
              :class="
                part(
                  'cell',
                  col.align === 'right' && 'text-end',
                  col.align === 'center' && 'text-center'
                )
              "
            >
              <slot
                :name="`cell-${col.key}`"
                :row="row"
                :value="readField(row, col.key)"
              >
                {{ readField(row, col.key) }}
              </slot>
            </tact-table-cell>
          </tact-table-row>
        </tact-table-body>
      </tact-table>
    </div>

    <div :class="mobileWrapperClass">
      <div
        v-if="props.loading"
        class="divide-border-200 flex flex-col divide-y"
      >
        <div
          v-for="(_, rowIdx) in skeletonArray"
          :key="rowIdx"
          class="space-y-3 p-4"
        >
          <div class="flex items-center gap-3">
            <tact-skeleton-line class="size-9 shrink-0 rounded-(--ui-avatar-radius)" />
            <div class="flex flex-1 flex-col gap-1.5">
              <tact-skeleton-line class="h-4 w-1/3" />
              <tact-skeleton-line class="h-3 w-1/2" />
            </div>
          </div>
          <tact-skeleton-line class="h-10 w-full rounded-xs" />
        </div>
      </div>

      <div
        v-else-if="props.rows.length === 0"
        class="p-6"
      >
        <reuse-empty-state />
      </div>

      <slot
        v-else-if="hasCustomMobileRows"
        name="mobile-rows"
      />

      <div
        v-else
        class="divide-border-200 flex flex-col divide-y"
      >
        <div
          v-for="row in props.rows"
          :key="getRowKey(row)"
          :class="
            part(
              'mobileRow',
              'focus-visible:outline-primary p-(--ui-cell-padding) transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2',
              isRowClickable() && 'hover:bg-surface-50 active:bg-surface-100 cursor-pointer'
            )
          "
          :tabindex="rowTabindex()"
          @click="() => handleRowClick(row)"
          @keydown.enter.self="() => handleRowClick(row)"
        >
          <slot
            name="mobile-row"
            :row="row"
          >
            <div class="flex flex-col gap-2">
              <div
                v-for="col in props.columns"
                v-show="col.key !== 'actions'"
                :key="col.key"
                class="text-body-sm grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] items-start gap-(--ui-gap) wrap-anywhere"
              >
                <span class="text-fg-500 font-medium">{{ col.label }}</span>
                <span :class="{ 'text-end': col.align === 'right' || !col.align }">
                  <slot
                    :name="`cell-${col.key}`"
                    :row="row"
                    :value="readField(row, col.key)"
                  >
                    {{ readField(row, col.key) }}
                  </slot>
                </span>
              </div>
            </div>
          </slot>
        </div>
      </div>
    </div>
  </div>
</template>
