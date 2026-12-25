import { mount } from "@vue/test-utils"
import axe from "axe-core"
import { describe, expect, it } from "vitest"
import { defineComponent } from "vue"
import {
  AppKitProvider,
  UiAlert,
  UiButton,
  UiCard,
  UiCheckbox,
  UiColorPicker,
  UiDropdown,
  UiInput,
  UiRadioGroup,
  UiRadioOption,
  UiRange,
  UiSelect,
  UiStatusBadge,
  UiSwitch,
  UiTable,
  UiTableBody,
  UiTableCell,
  UiTableHead,
  UiTableHeader,
  UiTableRow,
  UiTabStrip,
  UiTextarea
} from "../src"

const runAxe = async (element: HTMLElement) => {
  const result = await axe.run(element, {
    rules: {
      "color-contrast": { enabled: false },
      region: { enabled: false }
    }
  })
  const summary = result.violations
    .map(
      (v) =>
        `[${v.impact}] ${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(" ")).join(", ")})`
    )
    .join("\n")
  expect(result.violations, summary).toHaveLength(0)
}

describe("WAI-ARIA & WCAG 2.2 accessibility (axe-core)", () => {
  it("core form controls, buttons, tabs, alerts, and tables have zero axe violations", async () => {
    const Host = defineComponent({
      components: {
        AppKitProvider,
        UiAlert,
        UiButton,
        UiCard,
        UiCheckbox,
        UiColorPicker,
        UiDropdown,
        UiInput,
        UiRadioGroup,
        UiRadioOption,
        UiRange,
        UiSelect,
        UiStatusBadge,
        UiSwitch,
        UiTable,
        UiTableBody,
        UiTableCell,
        UiTableHead,
        UiTableHeader,
        UiTableRow,
        UiTabStrip,
        UiTextarea
      },
      data: () => ({
        text: "Studio",
        notes: "",
        role: "design",
        checked: true,
        enabled: true,
        choice: "a",
        slider: 50,
        tab: "one",
        color: "#7251b5"
      }),
      template: `
        <app-kit-provider>
          <main>
            <ui-card>
              <ui-input v-model="text" label="Workspace name" />
              <ui-textarea v-model="notes" label="Notes" />
              <ui-select
                v-model="role"
                label="Team"
                :options="[{ value: 'design', label: 'Design' }, { value: 'eng', label: 'Engineering' }]"
              />
              <ui-switch v-model="enabled" label="Weekly reports" />
              <label for="a11y-check">
                <ui-checkbox id="a11y-check" v-model="checked" />
                Accept terms
              </label>
              <ui-radio-group v-model="choice" aria-label="Plan">
                <ui-radio-option value="a">Starter</ui-radio-option>
                <ui-radio-option value="b">Pro</ui-radio-option>
              </ui-radio-group>
              <ui-range v-model="slider" :min="0" :max="100" mode="single" label="Opacity" />
              <ui-color-picker v-model="color" label="Accent" />
              <ui-tab-strip
                v-model="tab"
                :options="[{ value: 'one', label: 'One' }, { value: 'two', label: 'Two' }]"
              />
              <ui-button>Save</ui-button>
              <ui-dropdown :items="[{ value: 'edit', label: 'Edit' }]" />
              <ui-status-badge label="Active" color="success" />
              <ui-alert title="Notice">Saved changes.</ui-alert>
              <ui-table>
                <ui-table-header>
                  <ui-table-row>
                    <ui-table-head>Name</ui-table-head>
                    <ui-table-head>Status</ui-table-head>
                  </ui-table-row>
                </ui-table-header>
                <ui-table-body>
                  <ui-table-row>
                    <ui-table-cell>Website</ui-table-cell>
                    <ui-table-cell>Active</ui-table-cell>
                  </ui-table-row>
                </ui-table-body>
              </ui-table>
            </ui-card>
          </main>
        </app-kit-provider>
      `
    })

    const container = document.createElement("div")
    document.body.appendChild(container)
    const wrapper = mount(Host, { attachTo: container })
    try {
      await runAxe(container)
    } finally {
      wrapper.unmount()
      container.remove()
    }
  })
})
