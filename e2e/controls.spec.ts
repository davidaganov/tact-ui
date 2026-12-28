import { expect, type Page, test } from "@playwright/test"

const open = async (page: Page, scenario: string) => {
  await page.goto(`/e2e.html?case=control-${scenario}`)
}
const widerThanWindow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)

test("the autocomplete shows its option and lets go of the focus", async ({ page }) => {
  await open(page, "autocomplete")
  const dialog = page.getByRole("dialog")
  const field = page.getByRole("combobox", { name: "City" })
  const list = page.getByRole("listbox")
  await field.focus()
  await expect(list).toBeVisible()
  // While the list grows into place, scrolling to an option is a few pixels off
  await list.evaluate((node) =>
    Promise.allSettled(node.getAnimations().map(({ finished }) => finished))
  )
  for (let i = 0; i < 12; i++) await page.keyboard.press("ArrowDown")
  const option = page.getByRole("option", { name: "City 12", exact: true })
  await expect(option).toBeInViewport({ ratio: 0.99 })
  await expect(field).toHaveAttribute("aria-activedescendant", (await option.getAttribute("id"))!)

  await page.keyboard.press("Escape")
  await expect(list).toHaveCount(0)
  await expect(dialog).toBeVisible()

  await page.keyboard.press("ArrowDown")
  await expect(list).toBeVisible()
  await page.keyboard.press("Tab")
  await expect(page.getByRole("button", { name: "Find me" })).toBeFocused()
  await expect(list).toHaveCount(0)

  await page.keyboard.press("Escape")
  await expect(dialog).toHaveCount(0)
})

test("a carousel leaves the keys to a field inside of a slide", async ({ page }) => {
  await open(page, "carousel")
  const note = page.getByRole("textbox", { name: "Note of Second" })
  await note.fill("ab")
  for (const key of ["ArrowLeft", "Home", "End", "ArrowRight"]) await page.keyboard.press(key)
  await expect(note).toBeInViewport({ ratio: 0.99 })
  await expect(page.getByRole("button", { name: "2 / 3" })).toHaveAttribute("aria-current", "true")
})

test("a carousel works from right to left", async ({ page }) => {
  await open(page, "carousel")
  const carousel = page.getByRole("region", { name: "Tour" })
  await expect(carousel).toBeVisible()
  await page.evaluate(() => {
    document.documentElement.dir = "rtl"
  })
  await expect(page.getByText("Second slide")).toBeInViewport({ ratio: 0.99 })
  await carousel.focus()
  await page.keyboard.press("ArrowLeft")
  await expect(page.getByText("Third slide")).toBeInViewport({ ratio: 0.99 })
  await page.keyboard.press("ArrowRight")
  await expect(page.getByText("Second slide")).toBeInViewport({ ratio: 0.99 })
})

test("the month picker opens at its month and draws only what is visible", async ({ page }) => {
  await open(page, "month")
  await page.getByRole("combobox", { name: "Month" }).click()
  const selected = page.getByRole("option", { selected: true })
  await expect(selected).toHaveText("May 2026")
  await expect(selected).toBeInViewport({ ratio: 0.99 })
  expect(await page.getByRole("option").count()).toBeLessThan(40)

  await page.keyboard.type("december 2031")
  await page.keyboard.press("Enter")
  await expect(page.getByRole("combobox", { name: "Month" })).toHaveText("December 2031")
})

test("the panels of the navigation menu stay inside the window", async ({ page }) => {
  for (const width of [375, 900]) {
    await page.setViewportSize({ width, height: 600 })
    for (const name of ["Products", "Company"]) {
      await open(page, "navigation")
      await page.getByRole("button", { name }).click()
      await expect(page.getByRole("link", { name: `${name}: News` })).toBeInViewport({ ratio: 1 })
      expect(await widerThanWindow(page), `${name} at ${width}px`).toBeLessThanOrEqual(0)
    }
  }
})

test("the menus tell what is checked", async ({ page }) => {
  await open(page, "menus")
  const openings = {
    menubar: () => page.getByRole("menuitem", { name: "View" }).click(),
    "context menu": () => page.getByRole("group", { name: "Canvas" }).click({ button: "right" })
  }
  for (const [name, openMenu] of Object.entries(openings)) {
    await openMenu()
    const menu = page.getByRole("menu")
    const gridBox = menu.getByRole("menuitemcheckbox", { name: "Grid" })
    await expect(gridBox, name).toBeChecked()
    await expect(menu.getByRole("menuitemcheckbox", { name: "Ruler" }), name).not.toBeChecked()
    await expect(menu.getByRole("menuitemradio", { name: "List" }), name).toBeChecked()
    await expect(menu.getByRole("menuitem", { name: "Delete" }), name).toBeVisible()

    // A box can be checked without opening the menu once more
    await gridBox.click()
    await expect(gridBox, name).not.toBeChecked()
    await gridBox.click()
    await expect(gridBox, name).toBeChecked()
    await page.keyboard.press("Escape")
    await expect(menu, name).toHaveCount(0)
  }
})

test("a field names its control and leaves the value readable", async ({ page }) => {
  await open(page, "fields")
  // A `<label>` alone would replace what these buttons show
  for (const name of [
    "Period May 1 – May 9, 2026",
    "Months Feb – Apr",
    "Labels Select 1",
    /^Color .*#ff0000$/i
  ]) {
    await expect(page.getByRole("button", { name, exact: true })).toBeVisible()
  }
  // And these are no inputs, which a `<label>` does not name at all
  for (const name of ["Day", "Birthday", "Time", "Code", "Days", "View"]) {
    await expect(page.getByRole("group", { name, exact: true })).toBeVisible()
  }
  await expect(page.getByRole("radiogroup", { name: "Size", exact: true })).toBeVisible()
  await expect(page.getByRole("slider", { name: "Tone Hue", exact: true })).toBeVisible()
  for (const name of ["City", "Street"]) {
    await expect(page.getByRole("combobox", { name, exact: true })).toHaveText("Alpha")
  }
  await expect(page.getByRole("textbox", { name: "Paint", exact: true })).toHaveValue("#ff0000")
})

test("every control of a field with an error is red", async ({ page }) => {
  await open(page, "fields")
  await expect(page.getByText("Wrong")).toHaveCount(16)
  const plain = await page.locator("[data-field]").evaluateAll((fields) => {
    // The theme of the page sets the color, not the document
    const probe = fields[0]!.appendChild(document.createElement("i"))
    probe.style.color = "var(--ui-danger)"
    const danger = getComputedStyle(probe).color
    const isRed = (element: Element) => {
      const { borderTopColor, borderTopWidth } = getComputedStyle(element)
      return borderTopColor === danger && parseFloat(borderTopWidth) > 0
    }
    return fields
      .filter((field) => ![...field.querySelectorAll("*")].some(isRed))
      .map((field) => field.getAttribute("data-field"))
  })
  expect(plain).toEqual([])
})

test("menus have as many levels as their items", async ({ page }) => {
  await open(page, "menus")
  for (const trigger of [
    page.getByRole("button", { name: "More" }),
    page.getByRole("menuitem", { name: "File" })
  ]) {
    await trigger.click()
    await page.getByRole("menuitem", { name: "Share" }).focus()
    await page.keyboard.press("ArrowRight")
    // A heading is not an item, so the focus is on the next line
    await expect(page.getByText("People")).toBeVisible()
    await expect(page.getByRole("menuitem", { name: "People" })).toHaveCount(0)
    await expect(page.getByRole("menuitem", { name: "Team" })).toBeFocused()

    await page.keyboard.press("ArrowRight")
    const last = page.getByRole("menuitemcheckbox", { name: "Design" })
    await expect(last).toBeFocused()
    await expect(last).toBeChecked()
    // Its icon and the check mark
    await expect(last.locator("svg")).toHaveCount(2)
    await page.keyboard.press("Enter")
    await expect(page.getByTestId("selected")).toHaveText("design")
    await expect(page.getByRole("menu")).toHaveCount(0)
    await page.getByRole("group", { name: "Canvas" }).click({ button: "right" })
    await page.getByRole("menuitemcheckbox", { name: "Ruler" }).click()
    await expect(page.getByTestId("selected")).toHaveText("ruler")
  }
})
