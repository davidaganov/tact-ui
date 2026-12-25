import { mount } from "@vue/test-utils"
import axe from "axe-core"
import { describe, expect, it } from "vitest"
import { defineComponent } from "vue"
import {
  TactAlert,
  TactButton,
  TactCard,
  TactCheckbox,
  TactColorPicker,
  TactDropdown,
  TactInput,
  TactProvider,
  TactRadioGroup,
  TactRadioOption,
  TactRange,
  TactSelect,
  TactStatusBadge,
  TactSwitch,
  TactTable,
  TactTableBody,
  TactTableCell,
  TactTableHead,
  TactTableHeader,
  TactTableRow,
  TactTabStrip,
  TactTextarea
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
        TactProvider,
        TactAlert,
        TactButton,
        TactCard,
        TactCheckbox,
        TactColorPicker,
        TactDropdown,
        TactInput,
        TactRadioGroup,
        TactRadioOption,
        TactRange,
        TactSelect,
        TactStatusBadge,
        TactSwitch,
        TactTable,
        TactTableBody,
        TactTableCell,
        TactTableHead,
        TactTableHeader,
        TactTableRow,
        TactTabStrip,
        TactTextarea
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
        <tact-provider>
          <main>
            <tact-card>
              <tact-input v-model="text" label="Workspace name" />
              <tact-textarea v-model="notes" label="Notes" />
              <tact-select
                v-model="role"
                label="Team"
                :options="[{ value: 'design', label: 'Design' }, { value: 'eng', label: 'Engineering' }]"
              />
              <tact-switch v-model="enabled" label="Weekly reports" />
              <label for="a11y-check">
                <tact-checkbox id="a11y-check" v-model="checked" />
                Accept terms
              </label>
              <tact-radio-group v-model="choice" aria-label="Plan">
                <tact-radio-option value="a">Starter</tact-radio-option>
                <tact-radio-option value="b">Pro</tact-radio-option>
              </tact-radio-group>
              <tact-range v-model="slider" :min="0" :max="100" mode="single" label="Opacity" />
              <tact-color-picker v-model="color" label="Accent" />
              <tact-tab-strip
                v-model="tab"
                :options="[{ value: 'one', label: 'One' }, { value: 'two', label: 'Two' }]"
              />
              <tact-button>Save</tact-button>
              <tact-dropdown :items="[{ value: 'edit', label: 'Edit' }]" />
              <tact-status-badge label="Active" color="success" />
              <tact-alert title="Notice">Saved changes.</tact-alert>
              <tact-table>
                <tact-table-header>
                  <tact-table-row>
                    <tact-table-head>Name</tact-table-head>
                    <tact-table-head>Status</tact-table-head>
                  </tact-table-row>
                </tact-table-header>
                <tact-table-body>
                  <tact-table-row>
                    <tact-table-cell>Website</tact-table-cell>
                    <tact-table-cell>Active</tact-table-cell>
                  </tact-table-row>
                </tact-table-body>
              </tact-table>
            </tact-card>
          </main>
        </tact-provider>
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
