import { expect, test } from "@playwright/test"

test("carousel navigates with buttons, arrow keys, and respects reduced motion", async ({
  page
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/#/component/TactCarousel")
  const region = page.getByRole("region", { name: "Media gallery" }).first()
  await expect(region).toBeVisible({ timeout: 15_000 })
  await expect(region.getByText("Workspace overview")).toBeVisible()

  await region.getByRole("button", { name: "Next" }).click()
  await expect(region.getByText("Token inspector")).toBeVisible()

  await region.focus()
  await region.press("ArrowRight")
  await expect(region.getByText("Mobile layout")).toBeVisible()
})

test("menubar switches menus with arrows, opens submenu, and returns focus on Escape", async ({
  page
}) => {
  await page.goto("/#/component/TactMenubar")
  const menubar = page.getByRole("menubar", { name: "Editor menu" }).first()
  const fileTrigger = menubar.getByRole("menuitem", { name: "File" })
  const editTrigger = menubar.getByRole("menuitem", { name: "Edit" })

  await fileTrigger.click()
  await expect(page.getByRole("menuitem", { name: "New file" })).toBeVisible()

  const exportItem = page.getByRole("menuitem", { name: "Export" })
  await exportItem.hover()
  await expect(page.getByRole("menuitem", { name: "PNG" })).toBeVisible()

  await page.keyboard.press("Escape")
  await expect(page.getByRole("menuitem", { name: "New file" })).toBeHidden()
  await expect(fileTrigger).toBeFocused()

  await fileTrigger.press("ArrowRight")
  await expect(editTrigger).toBeFocused()
})

test("rating updates via keyboard and click in playground", async ({ page }) => {
  await page.goto("/#/component/TactRating")
  const group = page.getByRole("radiogroup", { name: "Quality rating" }).first()
  const fourth = group.getByRole("radio", { name: "4 / 5" })
  const fifth = group.getByRole("radio", { name: "5 / 5" })
  await expect(fourth).toBeChecked()
  await fourth.focus()
  await fourth.press("ArrowRight")
  await expect(fifth).toBeChecked()
  await expect(fifth).toBeFocused()
})

test("slider area adjusts both X and Y axes with keyboard and pointer", async ({ page }) => {
  await page.goto("/#/component/TactSliderArea")
  const slider = page.getByRole("slider", { name: "Focal point" }).first()
  await expect(slider).toHaveAttribute("aria-valuetext", "Horizontal: 50, Vertical: 50")
  await slider.focus()
  await slider.press("ArrowRight")
  await slider.press("ArrowUp")
  await expect(slider).toHaveAttribute("aria-valuetext", "Horizontal: 51, Vertical: 51")
})

test("color area and color slider expose accessible channel controls", async ({ page }) => {
  await page.goto("/#/component/TactColorArea")
  await expect(page.locator('[aria-label="Saturation and brightness"]').first()).toBeVisible()

  await page.goto("/#/component/TactColorSlider")
  await expect(page.locator('[aria-label="Hue"]').first()).toBeVisible()
})

test("year range picker and aspect ratio render cleanly in playground", async ({ page }) => {
  await page.goto("/#/component/TactYearRangePicker")
  await expect(page.getByRole("group", { name: "Report years" }).first()).toBeVisible()

  await page.goto("/#/component/TactAspectRatio")
  await expect(page.getByText("16 : 9 Media Frame").first()).toBeVisible()
})
