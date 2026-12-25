<script setup lang="ts">
import { type Component, computed, onUnmounted, ref, watch } from "vue"
import { DialogRoot, DialogTitle } from "reka-ui"
import { Repeat, RotateCcw } from "@lucide/vue"
import * as kit from "../../../src"
import {
  AppKitProvider,
  BaseCommandPaletteTrigger,
  BaseSearchField,
  BaseToastContainer,
  UiButton,
  UiCard,
  UiInput,
  UiRadioGroup,
  UiRadioOption,
  UiSelect,
  UiStatusBadge,
  UiSwitch,
  UiTable,
  UiTableBody,
  UiTableCell,
  UiTableHead,
  UiTableHeader,
  UiTableRow,
  type UiTheme,
  useToast
} from "../../../src"
import { usePlaygroundI18n } from "../i18n"
import { examples, isAnimated, isOverlay } from "../samples"
import PlaygroundCommandPalette from "./PlaygroundCommandPalette.vue"

const props = withDefaults(
  defineProps<{
    name: string
    values?: Record<string, unknown>
    text?: string
    theme: UiTheme
    dark: boolean
    inline?: boolean
  }>(),
  {
    values: () => ({}),
    text: "",
    inline: false
  }
)

const { t, kitLocale } = usePlaygroundI18n()
const toast = useToast()
const open = ref(false)
const localModel = ref<Record<string, unknown>>({})
const replayKey = ref(0)
const looping = ref(false)
const filterQuery = ref("")
const filterTeam = ref("design")
let loopTimer: ReturnType<typeof setInterval> | null = null

const stopLoop = () => {
  if (loopTimer) {
    clearInterval(loopTimer)
    loopTimer = null
  }
  looping.value = false
}

const handleReplay = () => {
  replayKey.value += 1
}

const handleToggleLoop = () => {
  if (looping.value) {
    stopLoop()
    return
  }
  looping.value = true
  replayKey.value += 1
  loopTimer = setInterval(() => {
    replayKey.value += 1
  }, 1800)
}

onUnmounted(stopLoop)

watch(
  () => props.name,
  () => {
    localModel.value = {}
    open.value = false
    replayKey.value = 0
    stopLoop()
  }
)

const isFullWidthDemo = computed(() =>
  [
    "BaseFilterBar",
    "BasePageHeader",
    "BaseSectionHeader",
    "BaseDetailHeader",
    "BaseStatGroup"
  ].includes(props.name)
)

const component = computed(() => kit[props.name as keyof typeof kit] as Component)

const bindings = computed(() => {
  const data: Record<string, unknown> = {
    ...examples[props.name],
    ...localModel.value,
    ...props.values
  }
  for (const key of ["modelValue", "code", "number", "from", "to", "page", "activeKey"]) {
    data["onUpdate:" + key] = (value: unknown) => {
      localModel.value = { ...localModel.value, [key]: value }
    }
  }
  if (isOverlay(props.name)) {
    data.modelValue = open.value
    data["onUpdate:modelValue"] = (value: boolean) => {
      open.value = value
    }
  }
  return data
})

const handleOpen = () => {
  open.value = true
}

const handleNotify = () => {
  toast.success("Project saved")
}
</script>

<template>
  <app-kit-provider
    v-bind="props.theme"
    :locale="kitLocale"
    :scheme="props.dark ? 'dark' : 'light'"
  >
    <div
      :class="
        props.inline
          ? 'flex min-w-0 items-center justify-center'
          : 'ui-background bg-background text-fg relative flex min-h-64 w-full flex-col items-center justify-center rounded-lg p-6 sm:p-8'
      "
    >
      <div
        v-if="!props.inline && isAnimated(props.name)"
        class="absolute top-3 right-3 z-10 flex items-center gap-1.5"
      >
        <ui-button
          size="xs"
          color="neutral"
          variant="outline"
          :prepend-icon="RotateCcw"
          @click="handleReplay"
        >
          {{ t.components.replay }}
        </ui-button>
        <ui-button
          size="xs"
          :color="looping ? 'primary' : 'neutral'"
          :variant="looping ? 'soft' : 'outline'"
          :prepend-icon="Repeat"
          :aria-pressed="looping"
          @click="handleToggleLoop"
        >
          {{ looping ? t.components.stopLoop : t.components.loop }}
        </ui-button>
      </div>

      <div
        class="min-w-0"
        :class="props.inline ? '' : 'mx-auto w-full max-w-xl'"
      >
        <div
          v-if="isOverlay(props.name)"
          class="text-center"
        >
          <ui-button @click="handleOpen">Open preview</ui-button>
        </div>

        <div
          v-if="props.name === 'BaseCommandPalette' || props.name === 'BaseCommandPaletteTrigger'"
          class="flex justify-center"
        >
          <base-command-palette-trigger
            v-if="props.name === 'BaseCommandPaletteTrigger'"
            v-bind="bindings"
            :placeholder="String(bindings.placeholder ?? 'Search')"
            :title="String(bindings.title ?? 'Search')"
            :mobile-label="String(bindings.mobileLabel ?? 'Search')"
            @open="handleOpen"
          />
          <ui-button
            v-else
            @click="handleOpen"
          >
            Search components
          </ui-button>
          <playground-command-palette
            v-model:open="open"
            :enabled="false"
          />
        </div>

        <div
          v-else-if="props.name === 'BaseToastContainer'"
          class="flex justify-center"
        >
          <ui-button @click="handleNotify">Show toast</ui-button>
          <base-toast-container v-bind="bindings" />
        </div>

        <dialog-root
          v-else-if="props.name === 'BaseDrawerHeader'"
          open
          :modal="false"
        >
          <component
            v-bind="bindings"
            :is="component"
          />
        </dialog-root>

        <ui-radio-group
          v-else-if="props.name === 'UiRadioGroup' || props.name === 'UiRadioOption'"
          v-bind="props.name === 'UiRadioGroup' ? bindings : {}"
        >
          <ui-radio-option
            value="design"
            v-bind="props.name === 'UiRadioOption' ? bindings : {}"
          >
            Design
          </ui-radio-option>
          <ui-radio-option value="dev">Engineering</ui-radio-option>
        </ui-radio-group>

        <ui-table
          v-else-if="props.name.startsWith('UiTable')"
          v-bind="props.name === 'UiTable' ? bindings : {}"
          class="min-w-0"
        >
          <ui-table-header v-bind="props.name === 'UiTableHeader' ? bindings : {}">
            <ui-table-row v-bind="props.name === 'UiTableRow' ? bindings : {}">
              <ui-table-head v-bind="props.name === 'UiTableHead' ? bindings : {}">
                Project
              </ui-table-head>
              <ui-table-head v-bind="props.name === 'UiTableHead' ? bindings : {}">
                Status
              </ui-table-head>
            </ui-table-row>
          </ui-table-header>
          <ui-table-body v-bind="props.name === 'UiTableBody' ? bindings : {}">
            <ui-table-row v-bind="props.name === 'UiTableRow' ? bindings : {}">
              <ui-table-cell v-bind="props.name === 'UiTableCell' ? bindings : {}">
                Orbit
              </ui-table-cell>
              <ui-table-cell v-bind="props.name === 'UiTableCell' ? bindings : {}">
                Active
              </ui-table-cell>
            </ui-table-row>
          </ui-table-body>
        </ui-table>

        <div
          v-else
          class="flex min-w-0"
          :class="isFullWidthDemo ? 'w-full' : 'justify-center'"
        >
          <component
            :is="component"
            :key="isAnimated(props.name) ? replayKey : undefined"
            v-bind="bindings"
            :class="isFullWidthDemo ? 'w-full' : undefined"
          >
            <template
              v-if="props.name === 'BaseFilterBar'"
              #trailing
            >
              <ui-button size="sm">New project</ui-button>
            </template>
            <template
              v-if="props.name === 'BasePageHeader'"
              #actions
            >
              <ui-button size="sm">New project</ui-button>
            </template>
            <template
              v-if="props.name === 'BaseResourceCard'"
              #footer
            >
              <div class="flex items-center justify-between pt-2">
                <ui-status-badge
                  size="xs"
                  color="success"
                  variant="dot"
                  label="Active"
                />
                <span class="text-fg-500 text-xs">12 components</span>
              </div>
            </template>
            <template
              v-if="props.name === 'BaseFilterBar'"
              #default
            >
              <base-search-field
                v-model="filterQuery"
                placeholder="Search projects..."
                class="w-full sm:w-52"
              />
              <ui-select
                v-model="filterTeam"
                size="sm"
                :options="[
                  { value: 'design', label: 'Design' },
                  { value: 'dev', label: 'Engineering' }
                ]"
              />
            </template>
            <template
              v-else-if="props.name === 'UiTransition' || props.name === 'UiReveal'"
              #default
            >
              <ui-card class="px-6 py-4 text-center">
                <p class="text-body-md text-fg-900 font-semibold">{{ props.text || "Welcome" }}</p>
                <p class="text-fg-500 mt-0.5 text-xs">Animated with theme motion tokens</p>
              </ui-card>
            </template>
            <template
              v-else-if="props.name === 'UiDialog'"
              #default
            >
              <dialog-title>Project settings</dialog-title>
              <ui-button
                class="mt-4"
                @click="open = false"
              >
                Close
              </ui-button>
            </template>
            <template
              v-else-if="props.name === 'SettingsRow'"
              #default
            >
              <ui-switch label="Enabled" />
            </template>
            <template
              v-else-if="props.name === 'FormSection'"
              #default
            >
              <ui-input label="Name" />
            </template>
            <template
              v-else-if="
                ['UiTooltip', 'AppKitProvider', 'AppShell', 'SplitLayout'].includes(props.name)
              "
              #default
            >
              <ui-button>Continue</ui-button>
            </template>
            <template
              v-else-if="props.text"
              #default
            >
              {{ props.text }}
            </template>
          </component>
        </div>
      </div>
    </div>
  </app-kit-provider>
</template>
