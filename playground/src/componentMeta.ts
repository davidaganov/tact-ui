import type { Entry } from "virtual:pure-catalog"

export interface KeyboardShortcut {
  key: string
  description: string
}

export interface ComponentDocsMeta {
  ariaUrl?: string
  keyboard?: readonly KeyboardShortcut[]
}

const APG = "https://www.w3.org/WAI/ARIA/apg/patterns"

const MENU_KEYS: KeyboardShortcut[] = [
  { key: "Enter / Space", description: "Opens the menu or activates the focused item." },
  { key: "ArrowDown / ArrowUp", description: "Moves focus to the next or previous item." },
  { key: "ArrowRight / ArrowLeft", description: "Opens or closes a nested submenu." },
  { key: "Escape", description: "Closes the menu and restores focus to the trigger." }
]

const DIALOG_KEYS: KeyboardShortcut[] = [
  { key: "Tab / Shift + Tab", description: "Moves focus within the modal focus trap." },
  { key: "Escape", description: "Closes the modal and restores focus to the trigger." }
]

const LIST_KEYS: KeyboardShortcut[] = [
  { key: "ArrowDown / ArrowUp", description: "Moves focus between options." },
  { key: "Home / End", description: "Moves focus to the first or last option." },
  { key: "Enter / Space", description: "Selects or toggles the active option." }
]

export const COMPONENT_DOCS_META: Record<string, ComponentDocsMeta> = {
  TactAccordion: {
    ariaUrl: `${APG}/accordion/`,
    keyboard: [
      { key: "Enter / Space", description: "Expands or collapses the focused section." },
      { key: "ArrowDown / ArrowUp", description: "Moves focus between section triggers." },
      { key: "Home / End", description: "Moves focus to the first or last trigger." }
    ]
  },
  TactAlert: { ariaUrl: `${APG}/alert/` },
  TactAutocomplete: {
    ariaUrl: `${APG}/combobox/`,
    keyboard: [
      { key: "ArrowDown / ArrowUp", description: "Navigates browser datalist suggestions." },
      { key: "Enter", description: "Commits the current value (ignored during IME composition)." }
    ]
  },
  TactBreadcrumb: { ariaUrl: `${APG}/breadcrumb/` },
  TactButton: {
    ariaUrl: `${APG}/button/`,
    keyboard: [
      { key: "Enter / Space", description: "Activates the button or toggles pressed state." }
    ]
  },
  TactCarousel: {
    ariaUrl: `${APG}/carousel/`,
    keyboard: [
      { key: "ArrowLeft / ArrowRight", description: "Moves to the previous or next slide." },
      { key: "Home / End", description: "Jumps to the first or last slide." }
    ]
  },
  TactCheckbox: {
    ariaUrl: `${APG}/checkbox/`,
    keyboard: [{ key: "Space", description: "Toggles the checked state." }]
  },
  TactCheckboxGroup: {
    ariaUrl: `${APG}/checkbox/`,
    keyboard: [
      { key: "Tab", description: "Moves focus across checkboxes in the group." },
      { key: "Space", description: "Toggles the focused checkbox or Select All." }
    ]
  },
  TactCollapse: {
    ariaUrl: `${APG}/disclosure/`,
    keyboard: [{ key: "Enter / Space", description: "Expands or collapses the disclosure panel." }]
  },
  TactColorArea: {
    ariaUrl: `${APG}/slider/`,
    keyboard: [
      { key: "ArrowLeft / ArrowRight", description: "Adjusts the horizontal color channel." },
      { key: "ArrowUp / ArrowDown", description: "Adjusts the vertical color channel." }
    ]
  },
  TactColorSlider: {
    ariaUrl: `${APG}/slider/`,
    keyboard: [
      { key: "ArrowLeft / ArrowRight", description: "Decreases or increases the channel value." },
      { key: "Home / End", description: "Jumps to the minimum or maximum value." }
    ]
  },
  TactConfirmDialog: { ariaUrl: `${APG}/alertdialog/`, keyboard: DIALOG_KEYS },
  TactContextMenu: {
    ariaUrl: `${APG}/menu-button/`,
    keyboard: [
      {
        key: "Shift + F10 / ContextMenu",
        description: "Opens the context menu from the keyboard."
      },
      ...MENU_KEYS.slice(1)
    ]
  },
  TactDataTable: { ariaUrl: `${APG}/table/` },
  TactDialog: { ariaUrl: `${APG}/dialogmodal/`, keyboard: DIALOG_KEYS },
  TactDrawer: { ariaUrl: `${APG}/dialogmodal/`, keyboard: DIALOG_KEYS },
  TactDropdown: { ariaUrl: `${APG}/menu-button/`, keyboard: MENU_KEYS },
  TactListbox: { ariaUrl: `${APG}/listbox/`, keyboard: LIST_KEYS },
  TactMenubar: {
    ariaUrl: `${APG}/menubar/`,
    keyboard: [
      { key: "ArrowLeft / ArrowRight", description: "Switches between top-level menus." },
      { key: "ArrowDown / ArrowUp", description: "Opens the menu and moves between items." },
      { key: "Escape", description: "Closes the menu and returns focus to the trigger." }
    ]
  },
  TactModal: { ariaUrl: `${APG}/dialogmodal/`, keyboard: DIALOG_KEYS },
  TactNumberField: {
    ariaUrl: `${APG}/spinbutton/`,
    keyboard: [
      { key: "ArrowUp / ArrowDown", description: "Increments or decrements by step." },
      { key: "PageUp / PageDown", description: "Adjusts by a larger step." },
      { key: "Home / End", description: "Sets the value to min or max when bounded." }
    ]
  },
  TactPillGroup: {
    ariaUrl: `${APG}/toolbar/`,
    keyboard: [
      { key: "ArrowLeft / ArrowRight", description: "Moves roving focus between pills." },
      { key: "Enter / Space", description: "Selects or toggles the focused pill." }
    ]
  },
  TactPopover: { ariaUrl: `${APG}/dialogmodal/`, keyboard: DIALOG_KEYS },
  TactRadioGroup: {
    ariaUrl: `${APG}/radio/`,
    keyboard: [
      { key: "ArrowDown / ArrowRight", description: "Moves focus and checks the next option." },
      { key: "ArrowUp / ArrowLeft", description: "Moves focus and checks the previous option." }
    ]
  },
  TactRange: {
    ariaUrl: `${APG}/slider/`,
    keyboard: [
      { key: "ArrowLeft / ArrowRight", description: "Decreases or increases the active thumb." },
      { key: "Home / End", description: "Moves the thumb to min or max." }
    ]
  },
  TactRating: {
    ariaUrl: `${APG}/radio/`,
    keyboard: [
      { key: "ArrowRight / ArrowUp", description: "Increases the rating by 1." },
      { key: "ArrowLeft / ArrowDown", description: "Decreases the rating by 1." },
      { key: "Home / End", description: "Sets the minimum (or 0 if clearable) / maximum rating." },
      { key: "Backspace / Delete / 0", description: "Clears the rating when clearable." }
    ]
  },
  TactSearchSelect: {
    ariaUrl: `${APG}/combobox/`,
    keyboard: [
      ...LIST_KEYS,
      { key: "Escape", description: "Closes the dropdown without changing the selection." }
    ]
  },
  TactSelect: { ariaUrl: `${APG}/listbox/`, keyboard: LIST_KEYS },
  TactSliderArea: {
    ariaUrl: `${APG}/slider/`,
    keyboard: [
      { key: "ArrowLeft / ArrowRight", description: "Adjusts the X axis (Shift for 10x step)." },
      { key: "ArrowUp / ArrowDown", description: "Adjusts the Y axis (Shift for 10x step)." },
      { key: "Home / End", description: "Jumps X to minX / maxX." },
      { key: "PageUp / PageDown", description: "Jumps Y to maxY / minY." }
    ]
  },
  TactSplitter: {
    ariaUrl: `${APG}/windowsplitter/`,
    keyboard: [
      { key: "ArrowLeft / ArrowRight", description: "Resizes horizontal panels." },
      { key: "Enter", description: "Collapses or restores a collapsible panel." }
    ]
  },
  TactSwitch: {
    ariaUrl: `${APG}/switch/`,
    keyboard: [{ key: "Space / Enter", description: "Toggles the switch state." }]
  },
  TactTabStrip: {
    ariaUrl: `${APG}/tabs/`,
    keyboard: [
      { key: "ArrowLeft / ArrowRight", description: "Moves focus between tabs." },
      { key: "Home / End", description: "Moves focus to the first or last tab." }
    ]
  },
  TactTabs: {
    ariaUrl: `${APG}/tabs/`,
    keyboard: [
      { key: "ArrowLeft / ArrowRight", description: "Moves focus between tabs." },
      { key: "Home / End", description: "Moves focus to the first or last tab." }
    ]
  },
  TactTagGroup: {
    ariaUrl: `${APG}/toolbar/`,
    keyboard: [
      { key: "ArrowLeft / ArrowRight", description: "Moves focus between tags." },
      { key: "Backspace / Delete", description: "Removes the focused tag and shifts focus." }
    ]
  },
  TactTagsInput: {
    keyboard: [
      { key: "Enter", description: "Adds the current text as a tag." },
      { key: "Backspace", description: "Selects and removes the last tag when the input is empty." }
    ]
  },
  TactToolbar: {
    ariaUrl: `${APG}/toolbar/`,
    keyboard: [
      { key: "ArrowLeft / ArrowRight", description: "Moves roving focus between commands." },
      { key: "Home / End", description: "Moves focus to the first or last command." }
    ]
  },
  TactTooltip: {
    ariaUrl: `${APG}/tooltip/`,
    keyboard: [{ key: "Escape", description: "Dismisses the visible tooltip." }]
  },
  TactTree: {
    ariaUrl: `${APG}/treeview/`,
    keyboard: [
      {
        key: "ArrowDown / ArrowUp",
        description: "Moves focus to the next or previous visible node."
      },
      { key: "ArrowRight / ArrowLeft", description: "Expands or collapses a branch node." },
      { key: "Enter / Space", description: "Selects the focused node." }
    ]
  }
}

export const formatComponentMarkdown = (
  entry: Entry,
  description: string,
  meta: ComponentDocsMeta | undefined,
  templateCode: string
): string => {
  const lines: string[] = [`# ${entry.name}`, ""]
  if (description) lines.push(description, "")
  if (meta?.ariaUrl) lines.push(`WAI-ARIA pattern: ${meta.ariaUrl}`, "")

  lines.push("## Import", "", "```ts", `import { ${entry.name} } from "tact-ui"`, "```", "")

  if (templateCode) {
    lines.push("## Example", "", "```vue", templateCode, "```", "")
  }

  if (entry.props.length) {
    lines.push("## Props", "", "| Name | Type | Default | Required |", "| --- | --- | --- | --- |")
    for (const prop of entry.props) {
      lines.push(
        `| \`${prop.name}\` | \`${prop.type.replace(/\|/g, "\\|")}\` | ${prop.initial ? `\`${prop.initial}\`` : "—"} | ${prop.required ? "yes" : "no"} |`
      )
    }
    lines.push("")
  }

  if (entry.events.length) {
    lines.push("## Events", "", ...entry.events.map((e) => `- \`${e}\``), "")
  }

  if (entry.slots.length) {
    lines.push("## Slots", "", ...entry.slots.map((s) => `- \`#${s}\``), "")
  }

  if (entry.methods.length) {
    lines.push("## Exposed Methods", "", ...entry.methods.map((m) => `- \`${m}\``), "")
  }

  if (entry.dataAttributes.length) {
    lines.push("## Data Attributes", "", ...entry.dataAttributes.map((a) => `- \`[${a}]\``), "")
  }

  if (entry.cssTokens.length) {
    lines.push("## CSS Tokens", "", ...entry.cssTokens.map((t) => `- \`${t}\``), "")
  }

  if (meta?.keyboard?.length) {
    lines.push("## Keyboard Interactions", "", "| Key | Description |", "| --- | --- |")
    for (const item of meta.keyboard) {
      lines.push(`| \`${item.key}\` | ${item.description} |`)
    }
    lines.push("")
  }

  return lines.join("\n").trim() + "\n"
}
