<script setup lang="ts">
import catalog from "virtual:pure-catalog"
import { type Component, computed, onMounted, onUnmounted, ref } from "vue"
import { DialogRoot, DialogTitle } from "reka-ui"
import * as kit from "../../../src"
import {
  AppKitProvider,
  BaseCommandPaletteTrigger,
  BaseToastContainer,
  resolveUiTheme,
  UiButton,
  UiInput,
  UiRadioGroup,
  UiRadioOption,
  UiSwitch,
  UiTable,
  UiTableBody,
  UiTableCell,
  UiTableHead,
  UiTableHeader,
  UiTableRow,
  useToast
} from "../../../src"
import { examples, isOverlay } from "../samples"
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
</script>
<template>
  <app-kit-provider
    v-if="name"
    v-bind="state.theme"
    :scheme="state.dark ? 'dark' : 'light'"
  >
    <div class="ui-background bg-background text-fg grid min-h-screen items-center p-6">
      <div class="mx-auto w-full min-w-0 max-w-xl">
        <div
          v-if="isOverlay(name)"
          class="text-center"
        >
          <ui-button @click="show">Open preview</ui-button>
        </div>
        <template v-if="name === 'BaseCommandPalette' || name === 'BaseCommandPaletteTrigger'">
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
        </template>
        <template v-else-if="name === 'BaseToastContainer'">
          <ui-button @click="notify">Show toast</ui-button>
          <base-toast-container v-bind="bindings" />
        </template>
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
          class="flex min-w-0 justify-center"
        >
          <component
            :is="component"
            v-bind="bindings"
          >
            <template
              v-if="name === 'AppShell'"
              #navigation
            >
              <ui-button variant="soft">Projects</ui-button>
            </template>
            <template
              v-if="name === 'SplitLayout'"
              #panel
            >
              Orbit Studio
            </template>
            <template
              v-if="name === 'UiTransition'"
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
              v-else-if="['UiTooltip', 'AppKitProvider', 'AppShell', 'SplitLayout'].includes(name)"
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
