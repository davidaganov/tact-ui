<script setup lang="ts">
import { computed, ref } from "vue"
import { Bell, Copy, Plus, Search, Share2, Trash2, X } from "@lucide/vue"
import {
  TactActionSheet,
  TactAlert,
  TactAvatar,
  TactButton,
  TactCard,
  TactCheckbox,
  TactDrawer,
  TactDropdown,
  TactInput,
  TactListGroup,
  TactListItem,
  TactModal,
  TactProgressBar,
  TactProvider,
  TactRange,
  TactSelect,
  TactStatusBadge,
  TactSwitch,
  TactTable,
  TactTableBody,
  TactTableCell,
  TactTableRow,
  TactTabStrip,
  type UiTheme,
  useToast
} from "../../../src"
import { usePlaygroundI18n } from "../i18n"

const props = defineProps<{
  theme: UiTheme
  dark: boolean
  mobile: boolean
  label?: string
}>()

const { t, kitLocale } = usePlaygroundI18n()
const toast = useToast()

const profile = ref("Tact Studio")
const email = ref("team@tact-ui.dev")
const role = ref("design")
const reports = ref(true)
const copyBilling = ref(true)
const rateLimit = ref(65)
const saved = ref(false)
const period = ref("7d")
const weekly = computed(() => period.value === "7d")
const bars = computed(() =>
  weekly.value ? [24, 45, 36, 64, 50, 73, 95] : [54, 25, 63, 37, 62, 46, 80, 58, 89, 71, 95, 78]
)
const query = ref("")
const items = ref(["Website redesign", "Mobile app", "Design tokens"])
const rows = computed(() =>
  items.value.filter((item) => item.toLowerCase().includes(query.value.trim().toLowerCase()))
)

const modalOpen = ref(false)
const drawerOpen = ref(false)
const sheetOpen = ref(false)
const inviteEmail = ref("alex@tact-ui.dev")

const add = () => {
  let index = items.value.length + 1
  while (items.value.includes("Project " + index)) index++
  const name = query.value.trim() || "Project " + index
  if (!items.value.includes(name)) items.value.unshift(name)
  query.value = ""
}

const remove = (name: string) => {
  items.value = items.value.filter((item) => item !== name)
}

const showToast = () => {
  toast.success(t.value.themes.sample.toastSaved)
}

const handleSheetSelect = (value: string) => {
  toast.info(value)
}
</script>

<template>
  <tact-provider
    v-bind="props.theme"
    :locale="kitLocale"
    :scheme="props.dark ? 'dark' : 'light'"
  >
    <div
      class="ui-background bg-background text-fg border-border-200 @container/sample min-w-0 border p-4 sm:p-5"
      :class="props.mobile ? 'w-full max-w-[390px] rounded-2xl shadow-2' : 'rounded-xl'"
    >
      <div class="text-fg-500 mb-4 flex items-center justify-between text-xs font-medium">
        <span class="capitalize">{{ props.label ?? props.theme.preset }}</span>
        <span class="font-mono">
          {{ props.dark ? t.themes.inspector.dark : t.themes.inspector.light }}
        </span>
      </div>

      <div class="grid items-start gap-4 @[680px]/sample:grid-cols-2">
        <div class="min-w-0 space-y-4">
          <tact-card class="flex flex-col gap-(--ui-gap)">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="flex items-center gap-2.5">
                <tact-avatar
                  compact
                  size-class="size-8"
                >
                  <template #fallback>TS</template>
                </tact-avatar>
                <div>
                  <h2 class="text-h5 text-fg-900">{{ t.themes.sample.visitors }}</h2>
                  <p class="text-fg-500 text-xs">{{ t.themes.sample.activeSessions }}</p>
                </div>
              </div>
              <tact-status-badge
                color="success"
                variant="soft"
                :label="weekly ? t.themes.sample.vsLastWeek : t.themes.sample.vsLastYear"
              />
            </div>
            <strong class="text-h2 text-fg-900 tabular-nums">
              {{ weekly ? "12,480" : "186,240" }}
            </strong>
            <div
              class="border-border-200 flex h-24 items-end gap-1.5 border-b pb-1"
              aria-hidden="true"
            >
              <div
                v-for="(value, index) in bars"
                :key="index"
                class="flex-1 rounded-t-xs transition-colors"
                :class="index === bars.length - 1 ? 'bg-primary' : 'bg-primary-200'"
                :style="{ height: value + '%' }"
              />
            </div>
            <div class="flex flex-wrap items-center justify-between gap-2">
              <tact-tab-strip
                v-model="period"
                size="sm"
                :options="[
                  { value: '7d', label: t.themes.sample.days7 },
                  { value: '12m', label: t.themes.sample.months12 }
                ]"
              />
              <tact-dropdown
                size="xs"
                :items="[
                  { value: 'csv', label: t.themes.sample.exportCsv },
                  { value: 'share', label: t.themes.sample.shareReport }
                ]"
              />
            </div>
            <div class="space-y-1.5 pt-1">
              <div class="flex items-center justify-between text-xs">
                <span class="text-fg-500">{{ t.themes.sample.storageUsed }}</span>
                <span class="text-fg font-medium tabular-nums">72%</span>
              </div>
              <tact-progress-bar
                :value="72"
                color="primary"
              />
            </div>
          </tact-card>

          <div class="grid grid-cols-2 gap-3">
            <tact-card
              variant="gradient"
              color="primary"
              class="flex flex-col gap-1"
            >
              <span class="text-xs opacity-85">{{ t.themes.sample.bentoActive }}</span>
              <strong class="text-h4 tabular-nums">24 / 28</strong>
            </tact-card>
            <tact-card
              variant="pastel"
              color="success"
              class="flex flex-col gap-1"
            >
              <span class="text-xs opacity-85">{{ t.themes.sample.bentoRevenue }}</span>
              <strong class="text-h4 tabular-nums">+18.4%</strong>
            </tact-card>
          </div>

          <tact-card class="flex flex-col gap-(--ui-gap)">
            <h2 class="text-h5 text-fg-900">{{ t.themes.sample.overlays }}</h2>
            <div class="flex flex-wrap gap-2">
              <tact-button
                size="sm"
                @click="modalOpen = true"
              >
                {{ t.themes.sample.modal }}
              </tact-button>
              <tact-button
                size="sm"
                variant="soft"
                @click="drawerOpen = true"
              >
                {{ t.themes.sample.drawer }}
              </tact-button>
              <tact-button
                size="sm"
                variant="outline"
                @click="sheetOpen = true"
              >
                {{ t.themes.sample.sheet }}
              </tact-button>
              <tact-button
                size="sm"
                color="neutral"
                variant="soft"
                :prepend-icon="Bell"
                @click="showToast"
              >
                {{ t.themes.sample.toast }}
              </tact-button>
            </div>
          </tact-card>

          <tact-list-group :title="t.themes.sample.quickList">
            <tact-list-item
              title="Design System"
              description="1,240 messages · 2m ago"
              interactive
              chevron
              @click="sheetOpen = true"
            >
              <template #leading>
                <tact-avatar
                  compact
                  action-mode="none"
                  size-class="size-8"
                >
                  <template #fallback>DS</template>
                </tact-avatar>
              </template>
            </tact-list-item>
            <tact-list-item
              title="Mobile Release"
              description="Ready for QA"
              interactive
              chevron
              @click="drawerOpen = true"
            >
              <template #leading>
                <tact-avatar
                  compact
                  action-mode="none"
                  size-class="size-8"
                >
                  <template #fallback>MR</template>
                </tact-avatar>
              </template>
            </tact-list-item>
          </tact-list-group>

          <tact-alert
            color="info"
            variant="accent"
            :title="t.themes.sample.digestTitle"
          >
            {{ t.themes.sample.digestBody }}
          </tact-alert>
        </div>

        <div class="min-w-0 space-y-4">
          <tact-card class="flex flex-col gap-(--ui-gap)">
            <div class="flex items-center justify-between gap-2">
              <h2 class="text-h5 text-fg-900">{{ t.themes.sample.projects }}</h2>
              <tact-status-badge
                color="primary"
                :label="`${items.length} ${t.themes.sample.activeCount}`"
              />
            </div>
            <div class="flex items-center gap-2">
              <tact-input
                v-model="query"
                size="sm"
                class="min-w-0 flex-1"
                :leading-icon="Search"
                :aria-label="t.themes.sample.findOrCreate"
                :placeholder="t.themes.sample.findOrCreate"
                @keydown.enter="add"
              />
              <tact-button
                size="sm"
                :icon="Plus"
                :aria-label="t.themes.sample.findOrCreate"
                @click="add"
              />
            </div>
            <tact-table class="min-w-0">
              <tact-table-body>
                <tact-table-row
                  v-for="(name, index) in rows"
                  :key="name"
                  class="last:border-b-0"
                >
                  <tact-table-cell class="px-3">
                    <span class="flex items-center gap-2">
                      <span
                        class="size-2 shrink-0 rounded-full"
                        :class="index % 2 ? 'bg-primary-300' : 'bg-primary'"
                      />
                      <span class="truncate">{{ name }}</span>
                    </span>
                  </tact-table-cell>
                  <tact-table-cell class="px-3 text-right">
                    <tact-button
                      color="neutral"
                      variant="ghost"
                      size="xs"
                      :icon="X"
                      :aria-label="name"
                      @click="() => remove(name)"
                    />
                  </tact-table-cell>
                </tact-table-row>
              </tact-table-body>
            </tact-table>
            <p
              v-if="!rows.length"
              class="text-fg-500 text-xs"
            >
              {{ t.themes.sample.pressPlusHint }}
            </p>
          </tact-card>

          <tact-card class="flex flex-col gap-(--ui-gap)">
            <div class="flex items-center justify-between gap-2">
              <h2 class="text-h5 text-fg-900">{{ t.themes.sample.workspaceSettings }}</h2>
              <tact-status-badge
                color="primary"
                variant="dot"
                :label="saved ? t.themes.sample.saved : t.themes.sample.draft"
              />
            </div>
            <div class="grid gap-(--ui-gap) @[520px]/sample:grid-cols-2">
              <tact-input
                v-model="profile"
                :label="t.themes.sample.displayName"
                @update:model-value="saved = false"
              />
              <tact-input
                v-model="email"
                type="email"
                :label="t.themes.sample.billingEmail"
                @update:model-value="saved = false"
              />
            </div>
            <tact-select
              v-model="role"
              :label="t.themes.sample.defaultTeam"
              width="w-full"
              :options="[
                { value: 'design', label: 'Design' },
                { value: 'engineering', label: 'Engineering' },
                { value: 'product', label: 'Product' }
              ]"
              @update:model-value="saved = false"
            />
            <tact-range
              v-model="rateLimit"
              mode="single"
              :min="10"
              :max="100"
              :label="t.themes.sample.requestLimit"
              @update:model-value="saved = false"
            />
            <tact-switch
              v-model="reports"
              :label="t.themes.sample.weeklyReports"
              @update:model-value="saved = false"
            />
            <tact-checkbox
              v-model="copyBilling"
              :label="t.themes.sample.acceptTerms"
              @update:model-value="saved = false"
            />
            <div class="flex justify-end gap-2 pt-1">
              <tact-button
                size="sm"
                color="neutral"
                variant="ghost"
                @click="saved = false"
              >
                {{ t.themes.actions.cancel }}
              </tact-button>
              <tact-button
                size="sm"
                :disabled="saved"
                @click="saved = true"
              >
                {{ saved ? t.themes.sample.saved : t.themes.actions.save }}
              </tact-button>
            </div>
          </tact-card>

          <div class="flex flex-wrap gap-2">
            <tact-button size="sm">{{ t.themes.sample.primary }}</tact-button>
            <tact-button
              size="sm"
              variant="soft"
            >
              {{ t.themes.sample.soft }}
            </tact-button>
            <tact-button
              size="sm"
              variant="outline"
            >
              {{ t.themes.sample.outline }}
            </tact-button>
            <tact-button
              size="sm"
              color="danger"
              variant="soft"
            >
              {{ t.themes.sample.delete }}
            </tact-button>
          </div>
        </div>
      </div>

      <tact-modal
        v-model="modalOpen"
        :title="t.themes.sample.modalTitle"
        :description="t.themes.sample.modalDescription"
      >
        <div class="space-y-3">
          <tact-input
            v-model="inviteEmail"
            type="email"
            :label="t.themes.sample.billingEmail"
          />
          <tact-select
            v-model="role"
            width="w-full"
            :label="t.themes.sample.defaultTeam"
            :options="[
              { value: 'design', label: 'Design' },
              { value: 'engineering', label: 'Engineering' },
              { value: 'product', label: 'Product' }
            ]"
          />
        </div>
        <template #footer>
          <tact-button
            size="sm"
            color="neutral"
            variant="ghost"
            @click="modalOpen = false"
          >
            {{ t.themes.actions.cancel }}
          </tact-button>
          <tact-button
            size="sm"
            @click="modalOpen = false"
          >
            {{ t.themes.actions.save }}
          </tact-button>
        </template>
      </tact-modal>

      <tact-drawer
        v-model="drawerOpen"
        size="sm"
        :title="t.themes.sample.drawerTitle"
        :description="t.themes.sample.drawerDescription"
      >
        <div class="space-y-4">
          <tact-alert
            color="success"
            variant="soft"
            :title="t.themes.sample.bentoActive"
          >
            {{ t.themes.sample.digestBody }}
          </tact-alert>
          <tact-progress-bar
            :value="84"
            color="success"
          />
          <tact-switch
            v-model="reports"
            :label="t.themes.sample.weeklyReports"
          />
        </div>
        <template #footer>
          <div class="flex justify-end gap-2">
            <tact-button
              size="sm"
              color="neutral"
              variant="ghost"
              @click="drawerOpen = false"
            >
              {{ t.themes.actions.cancel }}
            </tact-button>
            <tact-button
              size="sm"
              @click="drawerOpen = false"
            >
              {{ t.themes.actions.save }}
            </tact-button>
          </div>
        </template>
      </tact-drawer>

      <tact-action-sheet
        v-model="sheetOpen"
        show-close
        :title="t.themes.sample.sheetTitle"
        :items="[
          { value: 'share', label: t.themes.sample.shareReport, icon: Share2 },
          { value: 'copy', label: t.themes.sample.exportCsv, icon: Copy },
          { value: 'delete', label: t.themes.sample.delete, icon: Trash2, danger: true }
        ]"
        @select="handleSheetSelect"
      />
    </div>
  </tact-provider>
</template>
