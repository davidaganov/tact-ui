<script setup lang="ts">
import { type Component, computed, ref, watch } from "vue"
import { DialogRoot, DialogTitle } from "reka-ui"
import * as kit from "../../../src"
import {
  AppKitProvider,
  BaseCommandPaletteTrigger,
  BaseToastContainer,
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
  type UiTheme,
  useToast
} from "../../../src"
import { usePlaygroundI18n } from "../i18n"
import { examples, isOverlay } from "../samples"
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

const { kitLocale } = usePlaygroundI18n()
const toast = useToast()
const open = ref(false)
const localModel = ref<Record<string, unknown>>({})

watch(
  () => props.name,
  () => {
    localModel.value = {}
    open.value = false
  }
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
          : 'ui-background bg-background text-fg flex min-h-64 w-full items-center justify-center rounded-lg p-6 sm:p-8'
      "
    >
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

        <template
          v-if="props.name === 'BaseCommandPalette' || props.name === 'BaseCommandPaletteTrigger'"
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
        </template>

        <template v-else-if="props.name === 'BaseToastContainer'">
          <ui-button @click="handleNotify">Show toast</ui-button>
          <base-toast-container v-bind="bindings" />
        </template>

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
          class="flex min-w-0 justify-center"
        >
          <component
            :is="component"
            v-bind="bindings"
          >
            <template
              v-if="props.name === 'AppShell'"
              #navigation
            >
              <ui-button variant="soft">Projects</ui-button>
            </template>
            <template
              v-if="props.name === 'SplitLayout'"
              #panel
            >
              Orbit Studio
            </template>
            <template
              v-if="props.name === 'UiTransition'"
              #default
            >
              <div>{{ props.text }}</div>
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
