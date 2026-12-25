<script setup lang="ts">
import { computed, ref } from "vue"
import { SearchX } from "@lucide/vue"
import {
  BaseEmptyState,
  BaseSearchField,
  type ButtonVariant,
  UiAlert,
  UiButton,
  UiCard,
  type UiColor,
  UiInput,
  UiStatusBadge,
  UiTable,
  UiTableBody,
  UiTableCell,
  UiTableHead,
  UiTableHeader,
  UiTableRow,
  type UiTheme,
  uiThemeTokens,
  useToast
} from "../../../src"
import { usePlaygroundI18n } from "../i18n"

const props = defineProps<{ matrix: boolean; theme: UiTheme }>()
const toast = useToast()
const { t } = usePlaygroundI18n()

const colors = computed<UiColor[]>(() => [
  ...new Set([
    "primary",
    "secondary",
    "neutral",
    "success",
    "warning",
    "danger",
    "info",
    ...Object.keys(props.theme.colors)
  ])
])
const variants: ButtonVariant[] = ["solid", "soft", "outline", "ghost", "link"]
const filter = ref("")

const tokens = computed(() => {
  const q = filter.value.trim().toLowerCase()
  return Object.entries(uiThemeTokens(props.theme)).filter(
    ([key, value]) => !q || key.toLowerCase().includes(q) || value.toLowerCase().includes(q)
  )
})

const isColorValue = (value: string) => /^(#|rgb|hsl|oklch|color-mix)/i.test(value.trim())

const copy = async (key: string) => {
  const snippet = `var(${key})`
  try {
    await navigator.clipboard.writeText(snippet)
    toast.success(`Copied ${snippet}`)
  } catch {
    toast.info(snippet)
  }
}
</script>

<template>
  <template v-if="props.matrix">
    <ui-card :padding="false">
      <ui-table>
        <ui-table-header>
          <ui-table-row>
            <ui-table-head>{{ t.components.color }}</ui-table-head>
            <ui-table-head
              v-for="variant in variants"
              :key="variant"
              class="capitalize"
            >
              {{ variant }}
            </ui-table-head>
          </ui-table-row>
        </ui-table-header>
        <ui-table-body>
          <ui-table-row
            v-for="color in colors"
            :key="color"
          >
            <ui-table-cell class="font-medium capitalize">
              {{ color }}
            </ui-table-cell>
            <ui-table-cell
              v-for="variant in variants"
              :key="variant"
            >
              <ui-button
                size="sm"
                :color="color"
                :variant="variant"
              >
                Continue
              </ui-button>
            </ui-table-cell>
          </ui-table-row>
        </ui-table-body>
      </ui-table>
    </ui-card>

    <ui-card class="space-y-4">
      <h2 class="text-h5 text-fg-900 font-semibold">{{ t.components.interactiveStates }}</h2>
      <div class="flex flex-wrap gap-2">
        <ui-button>Default</ui-button>
        <ui-button loading>Loading</ui-button>
        <ui-button disabled>Disabled</ui-button>
      </div>
      <div class="grid gap-4 sm:grid-cols-3">
        <ui-input label="Default" />
        <ui-input
          disabled
          label="Disabled"
        />
        <ui-input
          label="Error"
          error="Required"
        />
      </div>
    </ui-card>

    <ui-card class="space-y-3">
      <h2 class="text-h5 text-fg-900 font-semibold">{{ t.components.alertsBadges }}</h2>
      <div
        v-for="color in colors"
        :key="color"
        class="grid items-center gap-3 lg:grid-cols-2"
      >
        <ui-alert :color="color">Status update</ui-alert>
        <div class="flex flex-wrap items-center gap-2">
          <ui-status-badge
            v-for="v in ['soft', 'outline', 'solid', 'dot'] as const"
            :key="v"
            :variant="v"
            :color="color"
            :label="v"
          />
        </div>
      </div>
    </ui-card>
  </template>

  <ui-card
    v-else
    class="space-y-4"
  >
    <div class="flex flex-wrap items-center justify-between gap-3">
      <base-search-field
        v-model="filter"
        size="sm"
        :placeholder="t.components.filterTokens"
        class="w-full sm:max-w-xs"
      />
      <span class="text-fg-500 font-mono text-xs tabular-nums">
        {{ tokens.length }} {{ t.components.tokensCount }}
      </span>
    </div>

    <ui-table v-if="tokens.length">
      <ui-table-header>
        <ui-table-row>
          <ui-table-head>{{ t.components.token }}</ui-table-head>
          <ui-table-head>{{ t.components.value }}</ui-table-head>
        </ui-table-row>
      </ui-table-header>
      <ui-table-body>
        <ui-table-row
          v-for="[key, value] in tokens"
          :key="key"
          class="cursor-pointer"
          @click="() => copy(key)"
        >
          <ui-table-cell class="font-mono text-xs font-medium">
            {{ key }}
          </ui-table-cell>
          <ui-table-cell class="font-mono text-xs break-all">
            <span class="inline-flex items-center gap-2">
              <span
                v-if="isColorValue(value)"
                class="border-border-200 inline-block size-3.5 shrink-0 rounded-xs border"
                :style="{ background: value }"
              />
              <span class="text-fg-700">{{ value }}</span>
            </span>
          </ui-table-cell>
        </ui-table-row>
      </ui-table-body>
    </ui-table>

    <base-empty-state
      v-else
      :title="t.components.noTokens"
      :description="t.components.noTokensHint"
      :icon="SearchX"
    />
  </ui-card>
</template>
