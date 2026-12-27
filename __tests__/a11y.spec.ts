import { mount } from "@vue/test-utils"
import axe from "axe-core"
import { describe, expect, it } from "vitest"
import { defineComponent } from "vue"
import {
  TactAccordion,
  TactAlert,
  TactButton,
  TactCalendar,
  TactCard,
  TactCheckbox,
  TactCheckboxGroup,
  TactColorPicker,
  TactContextMenu,
  TactDateField,
  TactDropdown,
  TactEditable,
  TactForm,
  TactFormField,
  TactInput,
  TactListbox,
  TactNumberField,
  TactPillGroup,
  TactProgressBar,
  TactProvider,
  TactRadioGroup,
  TactRadioOption,
  TactRange,
  TactSelect,
  TactStatusBadge,
  TactStepper,
  TactSwitch,
  TactTable,
  TactTableBody,
  TactTableCell,
  TactTableHead,
  TactTableHeader,
  TactTableRow,
  TactTabStrip,
  TactTagGroup,
  TactTagsInput,
  TactTextarea,
  TactTimeField,
  TactTree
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
        TactAccordion,
        TactCalendar,
        TactContextMenu,
        TactDateField,
        TactTimeField,
        TactEditable,
        TactListbox,
        TactPillGroup,
        TactStepper,
        TactTree,
        TactTagGroup,
        TactButton,
        TactCard,
        TactCheckbox,
        TactCheckboxGroup,
        TactForm,
        TactFormField,
        TactNumberField,
        TactTagsInput,
        TactProgressBar,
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
              <tact-accordion :items="[{value:'note',label:'Note',content:'Content'}]"/>
              <tact-calendar model-value="2026-08-12"/>
              <tact-context-menu label="Actions" :items="[{value:'edit', label:'Edit'}]"/>
              <tact-date-field label="Start date" model-value="2026-08-12"/>
              <tact-time-field label="Start time" model-value="14:30"/>
              <tact-editable label="Title" model-value="Studio"/>
              <tact-listbox label="Teams" :options="[{value:'one',label:'One'}]"/>
              <tact-pill-group aria-label="Options" :options="[{value:'one',label:'One'}]"/>
              <tact-stepper label="Setup" :steps="[{label:'Account'},{label:'Team'}]"/>
              <tact-tag-group label="Tags" :model-value="['One','Two']"/>
              <tact-tree label="Files" :items="[{value:'file',label:'File'}]"/>
              <tact-form>
                <tact-form-field label="Seats" name="seats" hint="Available" error="Choose a number"><tact-number-field /></tact-form-field>
                <tact-form-field label="Tags" name="tags"><tact-tags-input :model-value="['Design']" /></tact-form-field>
                <tact-checkbox-group label="Teams" select-all-label="All" :options="[{value:'a',label:'A'}, {value:'b',label:'B'}]" :model-value="['a']"/>
                <tact-progress-bar :value="65"/>
              </tact-form>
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
  }, 15_000)
})
