import { expect, test } from "@playwright/test"

test("Tour advances, restores focus and removes its overlay", async ({ page }) => {
  const warnings: string[] = []
  page.on("console", (message) => {
    if (message.text().includes("Extraneous non-props attributes")) warnings.push(message.text())
  })
  await page.goto("/#/component/TactTour")
  const launch = page.getByRole("button", { name: "Start tour" }).first()
  await launch.waitFor()
  await expect(page.getByRole("button", { name: "Start tour" })).toHaveCount(1)
  await launch.click()
  const panel = page.locator("[data-tour-panel]")
  await expect(panel).toBeFocused()
  await page.locator("[id^=tour-][id$=-theme]").first().click()
  await expect(panel).toContainText("Preview")
  await panel.getByText("Back").click()
  await expect(panel).toContainText("Change the theme")
  await page.keyboard.press("Escape")
  await expect(launch).toBeFocused()
  await expect(page.locator("[data-tour-overlay]")).toHaveCount(0)
  await launch.click()
  await panel.getByText("Next").click()
  await panel.getByText("Next").click()
  await panel.getByText("Done").click()
  await expect(panel).toHaveCount(0)
  expect(warnings).toEqual([])
})
test("Core Hotspot is centered and opens without Tour", async ({ page }) => {
  const requests: string[] = []
  page.on("request", (req) => requests.push(req.url()))
  await page.goto("/#/component/TactHotspot")
  const button = page.getByRole("button", { name: "Theme settings", exact: true }).first()
  await button.waitFor()
  const offset = await button.evaluate((el) => {
    const box = el.getBoundingClientRect()
    const area = el.closest("[data-figma-preview]")!.getBoundingClientRect()
    return Math.abs(box.left + box.width / 2 - area.left - area.width / 2)
  })
  expect(offset).toBeLessThan(1)
  await button.click()
  await expect(page.getByRole("dialog").first()).toContainText("Choose a color")
  await page.evaluate(() => {
    document.addEventListener("animationstart", (event) => {
      if (event.animationName === "ui-hotspot-out") document.body.dataset.hotspotExit = "true"
    })
  })
  await page.keyboard.press("Escape")
  await expect(page.locator("body")).toHaveAttribute("data-hotspot-exit", "true")
  const panel = page.locator(".ui-hotspot-panel")
  await expect(panel).toHaveCount(0)
  for (const name of ["Hint on text", "Show hint"]) {
    await page
      .getByRole("combobox")
      .filter({ hasText: name === "Hint on text" ? "Marker" : "Text" })
      .first()
      .click()
    await page
      .getByRole("option", { name: name === "Hint on text" ? "Text" : "Button", exact: true })
      .click()
    const trigger = page.getByRole("button", { name, exact: true }).first()
    await trigger.click()
    await expect(panel).toContainText("Choose a color")
    await expect(trigger).toHaveAttribute("aria-expanded", "true")
    await trigger.click()
    await expect(panel).toHaveCount(0)
  }
  expect(requests.filter((url) => url.includes("/src/tour/"))).toEqual([])
})

test("Tour stays above a scrolling drawer", async ({ page }) => {
  await page.goto("/e2e.html?case=addon-tour")
  const launch = page.getByRole("button", { name: "Guide" })
  await launch.click()
  await expect(page.locator("#tour-end")).toBeInViewport()
  await expect(page.locator("[data-tour-panel]")).toBeFocused()
  await page.keyboard.press("Escape")
  await expect(launch).toBeFocused()
  await expect(page.locator("[data-tour-overlay]")).toHaveCount(0)
})

test("Theme Studio opens a guided tour", async ({ page }) => {
  await page.goto("/#/themes")
  await page.getByRole("button", { name: "Tour", exact: true }).first().click({ timeout: 15000 })
  const panel = page.locator("[data-tour-panel]")
  await expect(panel).toBeFocused()
  await panel.getByText("Next").click()
  await expect(panel).toContainText("Preview")
  await page.keyboard.press("Escape")
  await expect(page.locator("[data-tour-overlay]")).toHaveCount(0)
})

test("Tour follows contours and supports opting out and re-enabling", async ({ page }) => {
  await page.goto("/#/component/TactTour")
  await page.getByRole("button", { name: "Start tour" }).first().click()
  const spot = page.locator("[data-tour-spotlight]")
  const panel = page.locator("[data-tour-panel]")
  await expect(spot).toBeVisible()
  await expect
    .poll(() => spot.evaluate((el) => parseFloat(getComputedStyle(el).borderTopLeftRadius)))
    .toBeGreaterThan(12)
  const handle = await spot.elementHandle()
  await panel.getByText("Next").click()
  await expect(panel).toContainText("Preview")
  expect(await handle!.evaluate((el) => el.isConnected)).toBe(true)
  await expect
    .poll(() => spot.evaluate((el) => el.getBoundingClientRect().width))
    .toBeGreaterThan(200)
  await panel.getByText("Disable tours").click()
  await expect(spot).toHaveCount(0)
  await page.getByRole("button", { name: "Enable tours" }).first().click()
  await expect(panel).toBeFocused()
  await page.emulateMedia({ reducedMotion: "reduce" })
  await expect(spot).toHaveCSS("transition-duration", "0s")
})
