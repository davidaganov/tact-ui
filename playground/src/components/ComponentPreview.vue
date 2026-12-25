<script setup lang="ts">
import catalog from "virtual:pure-catalog"
import { type Component, computed, onUnmounted, ref, watch } from "vue"
import { DialogRoot, DialogTitle } from "reka-ui"
import { Repeat, RotateCcw } from "@lucide/vue"
import * as kit from "../../../src"
import {
  TactButton,
  TactCard,
  TactCommandPaletteTrigger,
  TactInput,
  TactProvider,
  TactRadioGroup,
  TactRadioOption,
  TactSearchField,
  TactSelect,
  TactSidebarNavItem,
  TactStatusBadge,
  TactSwitch,
  TactTable,
  TactTableBody,
  TactTableCell,
  TactTableHead,
  TactTableHeader,
  TactTableRow,
  TactToastContainer,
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
    framed?: boolean
    fullBleed?: boolean
  }>(),
  {
    values: () => ({}),
    text: "",
    inline: false,
    framed: false,
    fullBleed: false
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

const isFullWidthDemo = computed(
  () =>
    props.fullBleed ||
    [
      "TactInput",
      "TactPhoneInput",
      "TactMobileTabBar",
      "TactFilterBar",
      "TactPageHeader",
      "TactSectionHeader",
      "TactDetailHeader",
      "TactStatGroup"
    ].includes(props.name)
)

const component = computed(() => kit[props.name as keyof typeof kit] as Component)
const entry = computed(() => catalog.find((item) => item.name === props.name))

const bindings = computed(() => {
  const data: Record<string, unknown> = {
    ...examples[props.name],
    ...props.values,
    ...localModel.value
  }
  for (const field of entry.value?.props ?? []) {
    const key = field.name
    if (!entry.value?.events.includes(`update:${key}`) && key !== "activeKey") continue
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
  <tact-provider
    v-bind="props.theme"
    :locale="kitLocale"
    :scheme="props.dark ? 'dark' : 'light'"
  >
    <div
      :class="
        props.inline
          ? 'flex w-full min-w-0 items-center justify-center'
          : props.fullBleed
            ? 'ui-background bg-background text-fg flex min-h-screen w-full'
            : props.framed
              ? 'ui-background bg-background text-fg relative grid min-h-screen w-full items-center p-4 sm:p-6'
              : 'ui-background bg-background text-fg relative flex min-h-64 w-full flex-col items-center justify-center rounded-lg p-6 sm:p-8'
      "
    >
      <div
        v-if="!props.inline && isAnimated(props.name)"
        class="absolute top-3 right-3 z-10 flex items-center gap-1.5"
      >
        <tact-button
          size="xs"
          color="neutral"
          variant="outline"
          :prepend-icon="RotateCcw"
          @click="handleReplay"
        >
          {{ t.components.replay }}
        </tact-button>
        <tact-button
          size="xs"
          :color="looping ? 'primary' : 'neutral'"
          :variant="looping ? 'soft' : 'outline'"
          :prepend-icon="Repeat"
          :aria-pressed="looping"
          @click="handleToggleLoop"
        >
          {{ looping ? t.components.stopLoop : t.components.loop }}
        </tact-button>
      </div>

      <div
        class="min-w-0"
        :class="
          props.fullBleed
            ? 'flex w-full flex-col'
            : props.inline
              ? 'w-full'
              : 'mx-auto w-full max-w-xl'
        "
      >
        <div
          v-if="isOverlay(props.name)"
          class="text-center"
        >
          <tact-button @click="handleOpen">Open preview</tact-button>
        </div>

        <div
          v-if="props.name === 'TactCommandPalette' || props.name === 'TactCommandPaletteTrigger'"
          class="flex justify-center"
        >
          <tact-command-palette-trigger
            v-if="props.name === 'TactCommandPaletteTrigger'"
            v-bind="bindings"
            :placeholder="String(bindings.placeholder ?? 'Search')"
            :title="String(bindings.title ?? 'Search')"
            :mobile-label="String(bindings.mobileLabel ?? 'Search')"
            @open="handleOpen"
          />
          <tact-button
            v-else
            @click="handleOpen"
          >
            Search components
          </tact-button>
          <playground-command-palette
            v-model:open="open"
            :enabled="false"
          />
        </div>

        <div
          v-else-if="props.name === 'TactToastContainer'"
          class="flex justify-center"
        >
          <tact-button @click="handleNotify">Show toast</tact-button>
          <tact-toast-container v-bind="bindings" />
        </div>

        <dialog-root
          v-else-if="props.name === 'TactDrawerHeader'"
          open
          :modal="false"
        >
          <component
            v-bind="bindings"
            :is="component"
          />
        </dialog-root>

        <tact-radio-group
          v-else-if="props.name === 'TactRadioGroup' || props.name === 'TactRadioOption'"
          v-bind="props.name === 'TactRadioGroup' ? bindings : {}"
        >
          <tact-radio-option
            value="design"
            v-bind="props.name === 'TactRadioOption' ? bindings : {}"
          >
            Design
          </tact-radio-option>
          <tact-radio-option value="dev">Engineering</tact-radio-option>
        </tact-radio-group>

        <tact-table
          v-else-if="props.name.startsWith('TactTable')"
          v-bind="props.name === 'TactTable' ? bindings : {}"
          class="min-w-0"
        >
          <tact-table-header v-bind="props.name === 'TactTableHeader' ? bindings : {}">
            <tact-table-row v-bind="props.name === 'TactTableRow' ? bindings : {}">
              <tact-table-head v-bind="props.name === 'TactTableHead' ? bindings : {}">
                Project
              </tact-table-head>
              <tact-table-head v-bind="props.name === 'TactTableHead' ? bindings : {}">
                Status
              </tact-table-head>
            </tact-table-row>
          </tact-table-header>
          <tact-table-body v-bind="props.name === 'TactTableBody' ? bindings : {}">
            <tact-table-row v-bind="props.name === 'TactTableRow' ? bindings : {}">
              <tact-table-cell v-bind="props.name === 'TactTableCell' ? bindings : {}">
                Orbit
              </tact-table-cell>
              <tact-table-cell v-bind="props.name === 'TactTableCell' ? bindings : {}">
                Active
              </tact-table-cell>
            </tact-table-row>
          </tact-table-body>
        </tact-table>

        <div
          v-else
          class="flex min-w-0"
          :class="props.fullBleed ? 'flex-1' : isFullWidthDemo ? 'w-full' : 'justify-center'"
        >
          <component
            :is="component"
            :key="isAnimated(props.name) ? replayKey : undefined"
            v-bind="bindings"
            :class="isFullWidthDemo ? 'w-full min-w-0' : undefined"
          >
            <template
              v-if="props.name === 'TactPopover' || props.name === 'TactMultiSelectPopover'"
              #trigger
            >
              <tact-button>
                {{ props.name === "TactPopover" ? "Open popover" : "Choose teams" }}
              </tact-button>
            </template>
            <template
              v-if="props.name === 'TactAppShell'"
              #header
            >
              <span class="text-body-sm text-fg-900 font-semibold">Tact Studio</span>
              <tact-button size="xs">New project</tact-button>
            </template>
            <template
              v-else-if="props.name === 'TactSidebar'"
              #header
            >
              <span class="text-body-sm text-fg-900 font-semibold">Tact Studio</span>
            </template>
            <template
              v-if="props.name === 'TactAppShell'"
              #navigation
            >
              <tact-button
                size="sm"
                variant="soft"
                class="justify-start"
              >
                Overview
              </tact-button>
              <tact-button
                size="sm"
                variant="ghost"
                color="neutral"
                class="justify-start"
              >
                Projects
              </tact-button>
              <tact-button
                size="sm"
                variant="ghost"
                color="neutral"
                class="justify-start"
              >
                Settings
              </tact-button>
            </template>
            <template
              v-if="props.name === 'TactSplitLayout'"
              #panel
            >
              <div class="space-y-2">
                <p class="text-h4 text-fg-900 font-semibold">Tact Studio</p>
                <p class="text-body-sm text-fg-600">
                  Design system workspace with shared tokens and accessible components.
                </p>
              </div>
            </template>
            <template
              v-if="props.name === 'TactFilterBar'"
              #trailing
            >
              <tact-button size="md">New project</tact-button>
            </template>
            <template
              v-if="props.name === 'TactPageHeader'"
              #actions
            >
              <tact-button size="sm">New project</tact-button>
            </template>
            <template
              v-if="props.name === 'TactResourceCard'"
              #footer
            >
              <div class="flex items-center justify-between pt-2">
                <tact-status-badge
                  size="xs"
                  color="success"
                  variant="dot"
                  label="Active"
                />
                <span class="text-fg-500 text-xs">12 components</span>
              </div>
            </template>
            <template
              v-if="props.name === 'TactAppShell'"
              #default
            >
              <div class="space-y-3">
                <tact-card>
                  <p class="text-body-md text-fg-900 font-semibold">Workspace overview</p>
                  <p class="text-fg-500 mt-1 text-xs">
                    Responsive container-aware shell with header, sidebar, and main content.
                  </p>
                </tact-card>
              </div>
            </template>
            <template
              v-else-if="props.name === 'TactSplitLayout'"
              #default
            >
              <tact-card class="space-y-3">
                <p class="text-body-md text-fg-900 font-semibold">Sign in</p>
                <tact-input
                  label="Email"
                  placeholder="team@tact-ui.dev"
                />
                <tact-button class="w-full">Continue</tact-button>
              </tact-card>
            </template>
            <template
              v-else-if="props.name === 'TactSidebar'"
              #default
            >
              <tact-sidebar-nav-item
                :item="{ key: 'overview', label: 'Overview' }"
                active
              />
              <tact-sidebar-nav-item :item="{ key: 'projects', label: 'Projects' }" />
              <tact-sidebar-nav-item :item="{ key: 'settings', label: 'Settings' }" />
            </template>
            <template
              v-else-if="props.name === 'TactFilterBar'"
              #default
            >
              <tact-search-field
                v-model="filterQuery"
                size="md"
                placeholder="Search projects..."
                class="w-full md:max-w-52"
              />
              <tact-select
                v-model="filterTeam"
                size="md"
                label="Team"
                hide-label
                :options="[
                  { value: 'design', label: 'Design' },
                  { value: 'dev', label: 'Engineering' }
                ]"
              />
            </template>
            <template
              v-else-if="props.name === 'TactTransition' || props.name === 'TactReveal'"
              #default
            >
              <tact-card class="px-6 py-4 text-center">
                <p class="text-body-md text-fg-900 font-semibold">{{ props.text || "Welcome" }}</p>
                <p class="text-fg-500 mt-0.5 text-xs">Animated with theme motion tokens</p>
              </tact-card>
            </template>
            <template
              v-else-if="props.name === 'TactDialog'"
              #default
            >
              <dialog-title>Project settings</dialog-title>
              <tact-button
                class="mt-4"
                @click="open = false"
              >
                Close
              </tact-button>
            </template>
            <template
              v-else-if="props.name === 'TactSettingsRow'"
              #default
            >
              <tact-switch label="Enabled" />
            </template>
            <template
              v-else-if="props.name === 'TactFormSection'"
              #default
            >
              <tact-input label="Name" />
            </template>
            <template
              v-else-if="['TactTooltip', 'TactProvider'].includes(props.name)"
              #default
            >
              <tact-button>Continue</tact-button>
            </template>
            <template
              v-else-if="props.name === 'TactScrollBlock'"
              #default
            >
              <p
                v-for="(line, index) in props.text.split(' · ').filter(Boolean)"
                :key="index"
                class="flex h-8 items-center px-3 text-sm"
              >
                {{ line }}
              </p>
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
  </tact-provider>
</template>
