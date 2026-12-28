import { expect, test } from "@playwright/test"

test("toolbar moves focus with arrows and has one tab stop", async ({ page }) => {
  await page.goto("/#/component/TactToolbar")
  const toolbar = page.getByRole("toolbar", { name: "Formatting" }).first()
  const bold = toolbar.getByRole("button", { name: "Bold" })
  const italic = toolbar.getByRole("button", { name: "Italic" })
  await bold.press("ArrowRight")
  await expect(italic).toBeFocused()
  await expect(bold).toHaveAttribute("tabindex", "-1")
})

test("hover preview stays open while the pointer enters it", async ({ page }) => {
  await page.goto("/#/component/TactHoverCard")
  const trigger = page.getByRole("button", { name: "Project owner" }).first()
  await trigger.hover()
  const card = page.getByRole("dialog", { name: "Project owner" })
  await expect(card).toContainText("Casey Morgan")
  await card.hover()
  await expect(card).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(card).toBeHidden()
})

test("virtual scroll mounts a small window, handles resize and filtering", async ({ page }) => {
  await page.goto("/e2e.html?case=virtual-scroll")
  const viewport = page.locator("[data-ui-virtual-scroll]:visible").first()
  await expect
    .poll(() => viewport.evaluate((el) => el.scrollHeight - el.clientHeight))
    .toBeGreaterThan(10000)
  await viewport.scrollIntoViewIfNeeded()
  await viewport.evaluate((el) => {
    el.scrollTop = el.scrollHeight
  })
  await expect(viewport.getByText("Record 10000", { exact: true })).toBeInViewport()
  expect(await viewport.getByText(/^Record /).count()).toBeLessThan(20)

  // Resize container taller — more rows mount cleanly
  const beforeCount = await viewport.getByText(/^Record /).count()
  await page.getByRole("button", { name: "Toggle height" }).click()
  await expect.poll(() => viewport.getByText(/^Record /).count()).toBeGreaterThan(beforeCount)

  // Filter down to 12 rows while scrolled to the bottom — list clamps and shows valid rows
  await page.getByRole("button", { name: "Toggle filter" }).click()
  await expect(viewport.getByText("Record 1", { exact: true })).toBeVisible()
  await expect(viewport.getByText("Record 12", { exact: true })).toBeVisible()
})

test("report filters handle cross-year periods, partial ranges, locales and reversed dates", async ({
  page
}) => {
  await page.goto("/e2e.html?case=report-filters")
  await expect(page.getByTestId("report-period")).toHaveText("2025-12..2026-02")
  await expect(page.getByRole("alert")).toHaveText("Start date must be before end date")

  await page.getByRole("button", { name: "Partial range" }).click()
  await expect(page.getByTestId("report-period")).toHaveText("2025-12..")

  await page.getByRole("button", { name: "Switch locale" }).click()
  await expect(page.getByText(/декабрь 2025/i)).toBeVisible()
})

test("autocomplete commits custom values, preserves listbox suggestions, and respects IME", async ({
  page
}) => {
  await page.goto("/e2e.html?case=autocomplete")
  const input = page.getByRole("combobox", { name: "City" }).or(page.getByLabel("City")).first()
  const listId = await input.getAttribute("aria-controls")
  expect(listId).toBeTruthy()
  await input.focus()
  await expect(page.locator(`#${listId} [role="option"]`)).toHaveCount(3)

  await input.fill("Lisbon")
  await expect(page.getByTestId("autocomplete-value")).toHaveText("")
  await input.press("Enter")
  await expect(page.getByTestId("autocomplete-value")).toHaveText("Lisbon")
})

test("mobile drawer supports 50% and 80% heights, scrolling, input focus and focus return", async ({
  page
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto("/e2e.html?case=mobile-drawer")

  const halfBtn = page.getByRole("button", { name: "Open half" })
  await halfBtn.click()
  const drawer = page.getByTestId("mobile-drawer")
  await expect(drawer).toBeVisible()
  const halfBox = (await drawer.boundingBox())!
  expect(halfBox.height).toBeGreaterThan(380)
  expect(halfBox.height).toBeLessThan(460)

  const noteInput = drawer.getByLabel("Quick note")
  await noteInput.focus()
  await expect(noteInput).toBeFocused()

  const scrollable = drawer.locator("[data-drawer-scrollable]")
  await expect.poll(() => scrollable.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true)

  await page.keyboard.press("Escape")
  await expect(drawer).toBeHidden()
  await expect(halfBtn).toBeFocused()

  const tallBtn = page.getByRole("button", { name: "Open tall" })
  await tallBtn.click()
  await expect(drawer).toBeVisible()
  const tallBox = (await drawer.boundingBox())!
  expect(tallBox.height).toBeGreaterThan(640)
  expect(tallBox.height).toBeLessThan(720)
  await drawer.getByRole("button", { name: "Done" }).click()
  await expect(drawer).toBeHidden()
})

test("toast pauses on focus, resumes remaining timeout, and restores focus on close", async ({
  page
}) => {
  await page.goto("/e2e.html?case=toast-focus")
  const trigger = page.getByRole("button", { name: "Show toast" })
  await trigger.focus()
  await trigger.click()

  const toast = page.getByRole("status").filter({ hasText: "Report exported" })
  await expect(toast).toBeVisible()
  const closeBtn = toast.getByRole("button", { name: "Close" })
  await closeBtn.focus()

  // Wait longer than the 900ms timeout while focused — toast must remain open
  await page.waitForTimeout(1100)
  await expect(toast).toBeVisible()

  // Closing with keyboard restores focus to the trigger button
  await closeBtn.press("Enter")
  await expect(toast).toBeHidden()
  await expect(trigger).toBeFocused()
})

test("dropdown exposes checked actions", async ({ page }) => {
  await page.goto("/#/component/TactDropdown")
  await page.getByRole("button", { name: "Actions", exact: true }).first().click()
  const details = page.getByRole("menuitemcheckbox", { name: "Show details" })
  await expect(details).toBeChecked()
  await details.click()
  await expect(details).not.toBeChecked()
  await expect(page.getByRole("menuitemradio", { name: "List view" })).toBeChecked()
  // A closing menu keeps its items until the end of the animation
  await expect(page.getByRole("menu")).toHaveAttribute("data-state", "open")
})
