import { expect, type Locator, type Page, test } from "@playwright/test"
import axe from "axe-core"

const openCase = async (page: Page, name: string, params: Record<string, string> = {}) => {
  await page.goto(`/e2e.html?${new URLSearchParams({ case: name, ...params })}`)
  await expect(page.locator("main")).toBeVisible()
}
const events = (page: Page) => page.getByTestId("events")
const popper = (page: Page) => page.locator("[data-reka-popper-content-wrapper]")

const isOnTop = (element: Locator) =>
  element.evaluate((node) => {
    const { x, y, width, height } = node.getBoundingClientRect()
    return node.contains(document.elementFromPoint(x + width / 2, y + height / 2))
  })
const styleOf = (element: Locator, property: "boxShadow" | "opacity" | "zIndex") =>
  element.evaluate((node, name) => getComputedStyle(node)[name], property)

test.describe("overlays", () => {
  for (const popup of [
    "UiSelect",
    "UiSearchSelect",
    "UiPhoneInput",
    "UiDropdown",
    "UiColorPicker",
    "UiDatePicker",
    "UiTimePicker",
    "UiDateRangePicker",
    "BaseFilterMenu",
    "BaseSortingMenu"
  ]) {
    test(`${popup} opens above the dialog it belongs to`, async ({ page }) => {
      await openCase(page, "dialog", { popup })
      const dialog = page.getByTestId("dialog")
      const buttons = dialog.locator('button:not([aria-label="Clear"])')
      await (popup === "UiSelect" ? buttons.first() : buttons.last()).click()

      await expect(popper(page)).toBeVisible()
      await expect.poll(() => isOnTop(popper(page))).toBe(true)
      expect(await dialog.evaluate((node) => node.scrollHeight - node.clientHeight)).toBe(0)
    })
  }

  test("a tooltip is above the dialog", async ({ page }) => {
    await openCase(page, "dialog", { popup: "UiTooltip" })
    await page.getByRole("button", { name: "Delete the project" }).hover()
    await expect(popper(page)).toBeVisible()
    const layers = [popper(page), page.getByTestId("dialog")].map(async (element) =>
      Number(await styleOf(element, "zIndex"))
    )
    const [tooltip, dialog] = await Promise.all(layers)
    expect(tooltip).toBeGreaterThan(dialog!)
  })

  test("dismissing a toast keeps the dialog open", async ({ page }) => {
    await openCase(page, "toasts")
    const toasts = page.locator("[data-toast-id]")
    await expect(toasts).toHaveCount(4)
    await toasts.first().getByRole("button").click()
    await expect(toasts).toHaveCount(3)
    await expect(page.getByTestId("dialog")).toBeVisible()
  })

  for (const align of ["start", "center", "end"]) {
    test(`the filter menu fits a phone when its button is at the ${align}`, async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 700 })
      await openCase(page, "filters", { align })
      await page.getByRole("button", { name: "Filters" }).click()
      await expect(page.getByRole("button", { name: "Apply" })).toBeInViewport({ ratio: 1 })
      const box = (await popper(page).boundingBox())!
      expect(box.x).toBeGreaterThanOrEqual(0)
      expect(box.x + box.width).toBeLessThanOrEqual(375)
    })
  }
})

test.describe("typing and focus", () => {
  test("live validation does not interrupt typing", async ({ page }) => {
    await openCase(page, "fields")
    const field = page.getByPlaceholder("Live validation")
    await field.click()
    await page.keyboard.type("hello world")
    await expect(field).toHaveValue("hello world")
    await expect(field).toBeFocused()
  })

  test("focus is visible in an invalid field and in the calendar", async ({ page }) => {
    await openCase(page, "fields")
    const box = page.getByLabel("Email").locator("..")
    const idle = await styleOf(box, "boxShadow")
    await page.getByLabel("Email").focus()
    await expect.poll(() => styleOf(box, "boxShadow")).not.toBe(idle)

    await page.getByRole("button", { name: "Date" }).click()
    const day = page.getByRole("button", { name: /August 13, 2026/ })
    const idleDay = await styleOf(day, "boxShadow")
    await page.getByRole("button", { name: /August 12, 2026/ }).focus()
    await page.keyboard.press("ArrowRight")
    await expect(day).toBeFocused()
    await expect.poll(() => styleOf(day, "boxShadow")).not.toBe(idleDay)
  })

  test("the search select works without a mouse", async ({ page }) => {
    await openCase(page, "selects")
    const trigger = page.getByRole("combobox", { name: "Country" })
    const list = page.getByTestId("list")

    await trigger.focus()
    await page.keyboard.press("ArrowDown")
    await expect(list).toBeVisible()
    await page.keyboard.press("ArrowDown")
    await page.keyboard.press("ArrowDown")
    await page.keyboard.press("Enter")
    await expect(list).toBeHidden()
    await expect(trigger).toHaveText("Option 3")
    await expect(trigger).toBeFocused()

    await page.keyboard.press("Tab")
    await page.keyboard.press("Enter")
    await expect(events(page)).toHaveText("clear")
    await expect(list).toBeHidden()
    await expect(trigger).toBeFocused()

    await trigger.click()
    await expect(list).toBeVisible()
    await trigger.click()
    await expect(list).toBeHidden()
  })

  test("hovering an option does not stop the search in a select", async ({ page }) => {
    await openCase(page, "selects")
    await page.getByRole("combobox", { name: "Team" }).click()
    const search = page.getByPlaceholder("Search")
    await search.click()
    await page.keyboard.type("Opt")
    await page.getByRole("option").nth(3).hover()
    await page.keyboard.type("ion 5")
    await expect(search).toHaveValue("Option 5")
  })

  test("hidden links are not in the tab order", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 700 })
    await openCase(page, "hidden")
    await page.getByRole("button", { name: "Before" }).focus()
    await page.keyboard.press("Tab")
    await expect(page.getByRole("button", { name: "Details" })).toBeFocused()
    await page.keyboard.press("Tab")
    await expect(page.getByRole("button", { name: "After" })).toBeFocused()
  })
})

test.describe("cards, images and scrolling", () => {
  test("a link card opens with Enter", async ({ page }) => {
    await openCase(page, "cards")
    await page.getByRole("link", { name: "Projects" }).focus()
    await page.keyboard.press("Enter")
    await expect(page).toHaveURL(/#opened$/)
  })

  test("controls inside a clickable card keep their keys", async ({ page }) => {
    await openCase(page, "cards")
    await page.getByRole("button", { name: "Archive" }).last().focus()
    await page.keyboard.press("Enter")
    await page.getByLabel("Note").click()
    await page.keyboard.type("a b c")
    await expect(page.getByLabel("Note")).toHaveValue("a b c")
    await expect(events(page)).toHaveText("button")
  })

  test("a click on a picture selects it", async ({ page }) => {
    await openCase(page, "images")
    await page.getByRole("img", { name: "b.svg" }).click()
    await expect(events(page)).toHaveText("select b.svg")
    await expect(page.getByRole("dialog")).toHaveCount(0)
  })

  test("picture actions are visible on a touch screen", async ({ browser, baseURL }) => {
    const context = await browser.newContext({ baseURL, hasTouch: true, isMobile: true })
    const page = await context.newPage()
    await openCase(page, "images")
    const toolbar = page.getByRole("button", { name: "Remove" }).first().locator("..")
    expect(await styleOf(toolbar, "opacity")).toBe("1")
    await context.close()
  })

  test("scrollToBottom() reaches the end of the content", async ({ page }) => {
    await openCase(page, "scroll")
    await expect(page.getByText("Line 60", { exact: true })).not.toBeInViewport()
    await page.getByRole("button", { name: "Scroll down" }).click()
    await expect(page.getByText("Line 60", { exact: true })).toBeInViewport()
  })
})

test.describe("accessibility of open overlays", () => {
  for (const scheme of ["light", "dark"]) {
    test(`has no axe violations in the ${scheme} theme`, async ({ page }) => {
      for (const name of ["dialog", "confirm", "drawer", "palette", "toasts"]) {
        await openCase(page, name, { scheme })
        const overlay = page.getByRole("dialog").first()
        await expect(overlay).toBeVisible()
        await overlay.evaluate((node) =>
          Promise.all(node.getAnimations({ subtree: true }).map(({ finished }) => finished))
        )
        await page.addScriptTag({ content: axe.source })
        const violations = await page.evaluate(async () => {
          const engine = (window as Window & { axe?: typeof axe }).axe!
          const result = await engine.run(document, {
            // Page-level rules do not apply to a fixture with a single overlay
            rules: { region: { enabled: false }, "page-has-heading-one": { enabled: false } }
          })
          return result.violations.map(({ id, nodes }) => `${id}: ${nodes[0]?.html}`)
        })
        expect(violations, name).toEqual([])
      }
    })
  }
})
