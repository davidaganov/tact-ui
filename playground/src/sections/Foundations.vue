<script setup lang="ts">
import { computed, ref } from "vue"
import { SearchX } from "@lucide/vue"
import {
  type ButtonVariant,
  TactAlert,
  TactButton,
  TactCard,
  TactEmptyState,
  TactInput,
  TactSearchField,
  TactStatusBadge,
  TactTable,
  TactTableBody,
  TactTableCell,
  TactTableHead,
  TactTableHeader,
  TactTableRow,
  type UiColor,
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
    <tact-card :padding="false">
      <tact-table>
        <tact-table-header>
          <tact-table-row>
            <tact-table-head>{{ t.components.color }}</tact-table-head>
            <tact-table-head
              v-for="variant in variants"
              :key="variant"
              class="capitalize"
            >
              {{ variant }}
            </tact-table-head>
          </tact-table-row>
        </tact-table-header>
        <tact-table-body>
          <tact-table-row
            v-for="color in colors"
            :key="color"
          >
            <tact-table-cell class="font-medium capitalize">
              {{ color }}
            </tact-table-cell>
            <tact-table-cell
              v-for="variant in variants"
              :key="variant"
            >
              <tact-button
                size="sm"
                :color="color"
                :variant="variant"
              >
                Continue
              </tact-button>
            </tact-table-cell>
          </tact-table-row>
        </tact-table-body>
      </tact-table>
    </tact-card>

    <tact-card class="space-y-4">
      <h2 class="text-h5 text-fg-900 font-semibold">{{ t.components.interactiveStates }}</h2>
      <div class="flex flex-wrap gap-2">
        <tact-button>Default</tact-button>
        <tact-button loading>Loading</tact-button>
        <tact-button disabled>Disabled</tact-button>
      </div>
      <div class="grid gap-4 sm:grid-cols-3">
        <tact-input label="Default" />
        <tact-input
          disabled
          label="Disabled"
        />
        <tact-input
          label="Error"
          error="Required"
        />
      </div>
    </tact-card>

    <tact-card class="space-y-3">
      <h2 class="text-h5 text-fg-900 font-semibold">{{ t.components.alertsBadges }}</h2>
      <div
        v-for="color in colors"
        :key="color"
        class="grid items-center gap-3 lg:grid-cols-2"
      >
        <tact-alert :color="color">Status update</tact-alert>
        <div class="flex flex-wrap items-center gap-2">
          <tact-status-badge
            v-for="v in ['soft', 'outline', 'solid', 'dot'] as const"
            :key="v"
            :variant="v"
            :color="color"
            :label="v"
          />
        </div>
      </div>
    </tact-card>
  </template>

  <tact-card
    v-else
    class="space-y-4"
  >
    <div class="flex flex-wrap items-center justify-between gap-3">
      <tact-search-field
        v-model="filter"
        size="sm"
        :placeholder="t.components.filterTokens"
        class="w-full sm:max-w-xs"
      />
      <span class="text-fg-500 font-mono text-xs tabular-nums">
        {{ tokens.length }} {{ t.components.tokensCount }}
      </span>
    </div>

    <tact-table v-if="tokens.length">
      <tact-table-header>
        <tact-table-row>
          <tact-table-head>{{ t.components.token }}</tact-table-head>
          <tact-table-head>{{ t.components.value }}</tact-table-head>
        </tact-table-row>
      </tact-table-header>
      <tact-table-body>
        <tact-table-row
          v-for="[key, value] in tokens"
          :key="key"
          class="cursor-pointer"
          @click="() => copy(key)"
        >
          <tact-table-cell class="font-mono text-xs font-medium">
            {{ key }}
          </tact-table-cell>
          <tact-table-cell class="font-mono text-xs break-all">
            <span class="inline-flex items-center gap-2">
              <span
                v-if="isColorValue(value)"
                class="border-border-200 inline-block size-3.5 shrink-0 rounded-xs border"
                :style="{ background: value }"
              />
              <span class="text-fg-700">{{ value }}</span>
            </span>
          </tact-table-cell>
        </tact-table-row>
      </tact-table-body>
    </tact-table>

    <tact-empty-state
      v-else
      :title="t.components.noTokens"
      :description="t.components.noTokensHint"
      :icon="SearchX"
    />
  </tact-card>
</template>
