<script setup lang="ts">
import catalog from "virtual:pure-catalog"
import { type Component, computed, onMounted, onUnmounted, ref } from "vue"
import { DialogRoot, DialogTitle } from "reka-ui"
import * as kit from "../../../src"
import {
  AppKitProvider,
  BaseCommandPaletteTrigger,
  BaseSearchField,
  BaseSidebarNavItem,
  BaseToastContainer,
  resolveUiTheme,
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
  useToast
} from "../../../src"
import { examples, isOverlay, isViewportIsolated } from "../samples"
import PlaygroundCommandPalette from "./PlaygroundCommandPalette.vue"

const state = ref({
  name: "",
  values: {} as Record<string, unknown>,
  text: "",
  theme: resolveUiTheme(),
  dark: false
})
const open = ref(false)
const toast = useToast()
const name = computed(() => state.value.name)
const component = computed(() => kit[name.value as keyof typeof kit] as Component)
const bindings = computed(() => {
  const data: Record<string, unknown> = { ...examples[name.value], ...state.value.values }
  for (const key of ["modelValue", "code", "number", "from", "to", "page", "activeKey"]) {
    data["onUpdate:" + key] = (value: unknown) => {
      state.value.values[key] = value
    }
  }
  if (isOverlay(name.value)) {
    data.modelValue = open.value
    data["onUpdate:modelValue"] = (value: boolean) => {
      open.value = value
    }
  }
  return data
})
const receive = (event: MessageEvent) => {
  if (
    event.origin !== location.origin ||
    event.source !== parent ||
    event.data?.type !== "pure-preview"
  )
    return
  if (catalog.some((entry) => entry.name === event.data.name)) state.value = event.data
}
onMounted(() => {
  window.addEventListener("message", receive)
  parent.postMessage("pure-ready", location.origin)
})
onUnmounted(() => window.removeEventListener("message", receive))
const show = () => {
  open.value = true
}
const notify = () => toast.success("Project saved")
const fullBleed = computed(() => isViewportIsolated(name.value))
const filterQuery = ref("")
const filterTeam = ref("design")
</script>
<template>
  <app-kit-provider
    v-if="name"
    v-bind="state.theme"
    :scheme="state.dark ? 'dark' : 'light'"
  >
    <div
      class="ui-background bg-background text-fg min-h-screen"
      :class="fullBleed ? 'w-full' : 'grid items-center p-6'"
    >
      <div
        class="min-w-0"
        :class="fullBleed ? 'min-h-screen w-full' : 'mx-auto w-full max-w-xl'"
      >
        <div
          v-if="isOverlay(name)"
          class="text-center"
        >
          <ui-button @click="show">Open preview</ui-button>
        </div>
        <div
          v-if="name === 'BaseCommandPalette' || name === 'BaseCommandPaletteTrigger'"
          class="flex justify-center"
        >
          <base-command-palette-trigger
            v-if="name === 'BaseCommandPaletteTrigger'"
            v-bind="bindings"
            :placeholder="String(bindings.placeholder ?? 'Search')"
            :title="String(bindings.title ?? 'Search')"
            :mobile-label="String(bindings.mobileLabel ?? 'Search')"
            @open="show"
          />
          <ui-button
            v-else
            @click="show"
          >
            Search components
          </ui-button>
          <playground-command-palette
            v-model:open="open"
            :enabled="false"
          />
        </div>
        <div
          v-else-if="name === 'BaseToastContainer'"
          class="flex justify-center"
        >
          <ui-button @click="notify">Show toast</ui-button>
          <base-toast-container v-bind="bindings" />
        </div>
        <dialog-root
          v-else-if="name === 'BaseDrawerHeader'"
          open
          :modal="false"
        >
          <component
            v-bind="bindings"
            :is="component"
          />
        </dialog-root>
        <ui-radio-group
          v-else-if="name === 'UiRadioGroup' || name === 'UiRadioOption'"
          v-bind="name === 'UiRadioGroup' ? bindings : {}"
        >
          <ui-radio-option
            value="design"
            v-bind="name === 'UiRadioOption' ? bindings : {}"
          >
            Design
          </ui-radio-option>
          <ui-radio-option value="dev">Engineering</ui-radio-option>
        </ui-radio-group>
        <ui-table
          v-bind="name === 'UiTable' ? bindings : {}"
          v-else-if="name.startsWith('UiTable')"
          class="min-w-0"
        >
          <ui-table-header v-bind="name === 'UiTableHeader' ? bindings : {}">
            <ui-table-row v-bind="name === 'UiTableRow' ? bindings : {}">
              <ui-table-head v-bind="name === 'UiTableHead' ? bindings : {}">Project</ui-table-head>
              <ui-table-head v-bind="name === 'UiTableHead' ? bindings : {}">Status</ui-table-head>
            </ui-table-row>
          </ui-table-header>
          <ui-table-body v-bind="name === 'UiTableBody' ? bindings : {}">
            <ui-table-row v-bind="name === 'UiTableRow' ? bindings : {}">
              <ui-table-cell v-bind="name === 'UiTableCell' ? bindings : {}">Orbit</ui-table-cell>
              <ui-table-cell v-bind="name === 'UiTableCell' ? bindings : {}">Active</ui-table-cell>
            </ui-table-row>
          </ui-table-body>
        </ui-table>
        <div
          v-else
          class="flex min-w-0"
          :class="fullBleed ? 'min-h-screen w-full' : 'justify-center'"
        >
          <component
            :is="component"
            v-bind="bindings"
            :class="fullBleed ? 'min-h-screen w-full' : undefined"
          >
            <template
              v-if="name === 'AppShell'"
              #header
            >
              <span class="text-body-sm text-fg-900 font-semibold">Tact Studio</span>
              <ui-button size="xs">New project</ui-button>
            </template>
            <template
              v-else-if="name === 'BaseSidebar'"
              #header
            >
              <span class="text-body-sm text-fg-900 font-semibold">Tact Studio</span>
            </template>
            <template
              v-if="name === 'AppShell'"
              #navigation
            >
              <ui-button
                size="sm"
                variant="soft"
                class="justify-start"
              >
                Overview
              </ui-button>
              <ui-button
                size="sm"
                variant="ghost"
                color="neutral"
                class="justify-start"
              >
                Projects
              </ui-button>
              <ui-button
                size="sm"
                variant="ghost"
                color="neutral"
                class="justify-start"
              >
                Settings
              </ui-button>
            </template>
            <template
              v-if="name === 'SplitLayout'"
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
              v-if="name === 'BaseFilterBar'"
              #trailing
            >
              <ui-button size="sm">New project</ui-button>
            </template>
            <template
              v-if="name === 'BasePageHeader'"
              #actions
            >
              <ui-button size="sm">New project</ui-button>
            </template>
            <template
              v-if="name === 'BaseResourceCard'"
              #footer
            >
              <div class="flex items-center justify-between pt-2">
                <ui-status-badge
                  size="xs"
                  color="success"
                  variant="dot"
                  label="Active"
                />
                <span class="text-fg-400 text-xs">12 components</span>
              </div>
            </template>
            <template
              v-if="name === 'AppShell'"
              #default
            >
              <div class="space-y-3 p-4">
                <ui-card>
                  <p class="text-body-md text-fg-900 font-semibold">Workspace overview</p>
                  <p class="text-fg-500 mt-1 text-xs">
                    Responsive container-aware shell with header, sidebar, and main content.
                  </p>
                </ui-card>
              </div>
            </template>
            <template
              v-else-if="name === 'SplitLayout'"
              #default
            >
              <ui-card class="space-y-3">
                <p class="text-body-md text-fg-900 font-semibold">Sign in</p>
                <ui-input
                  label="Email"
                  placeholder="team@tact-ui.dev"
                />
                <ui-button class="w-full">Continue</ui-button>
              </ui-card>
            </template>
            <template
              v-else-if="name === 'BaseSidebar'"
              #default
            >
              <base-sidebar-nav-item
                :item="{ key: 'overview', label: 'Overview' }"
                active
              />
              <base-sidebar-nav-item :item="{ key: 'projects', label: 'Projects' }" />
              <base-sidebar-nav-item :item="{ key: 'settings', label: 'Settings' }" />
            </template>
            <template
              v-else-if="name === 'BaseFilterBar'"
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
              v-else-if="name === 'UiTransition'"
              #default
            >
              <div>{{ state.text }}</div>
            </template>
            <template
              v-else-if="name === 'UiDialog'"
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
              v-else-if="name === 'SettingsRow'"
              #default
            >
              <ui-switch label="Enabled" />
            </template>
            <template
              v-else-if="name === 'FormSection'"
              #default
            >
              <ui-input label="Name" />
            </template>
            <template
              v-else-if="['UiTooltip', 'AppKitProvider'].includes(name)"
              #default
            >
              <ui-button>Continue</ui-button>
            </template>
            <template
              v-else-if="state.text"
              #default
            >
              {{ state.text }}
            </template>
          </component>
        </div>
      </div>
    </div>
  </app-kit-provider>
</template>
