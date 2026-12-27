import { expect, test } from "@playwright/test"

test("catalog samples fit a narrow viewport in all seven presets", async ({ page }) => {
  test.setTimeout(120_000)
  await page.setViewportSize({ width: 320, height: 680 })

  for (const preset of [
    "terminal",
    "bold",
    "minimal",
    "soft",
    "glass",
    "studio",
    "native"
  ]) {
    await page.goto(`/e2e.html?case=catalog-width&preset=${preset}`)
    const samples = page.locator("section[data-component]")
    await expect(samples.first()).toBeVisible({ timeout: 20_000 })
    await expect
      .poll(
        () =>
          samples.evaluateAll((sections) =>
            sections
              .filter((section) => section.scrollWidth - section.clientWidth > 1)
              .map((section) => section.getAttribute("data-component"))
          ),
        { message: preset }
      )
      .toEqual([])
  }
})

test("the date picker stays within a narrow viewport in Bold", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 680 })
  await page.goto("/e2e.html?case=dialog&popup=TactDatePicker&preset=bold")
  await page.getByTestId("fields").locator('button[aria-haspopup="dialog"]').click()
  const calendar = page.locator('[data-ui-panel="dropdown"]')
  await expect(calendar).toBeVisible()
  await expect
    .poll(() => calendar.evaluate((el) => el.getBoundingClientRect().right))
    .toBeLessThan(320)
  await calendar.getByRole("button", { name: /next/i }).focus()
  await page.keyboard.press("Escape")
  await expect(calendar).toBeHidden()
})

test("One Dark applies its control shape and keyboard focus to the switch", async ({ page }) => {
  await page.goto("/#/themes")
  const studio = page.getByTestId("theme-studio")
  await studio.getByTestId("studio-preset-select").click()
  await page.getByTestId("studio-curated-one-dark").click()
  await studio.getByRole("button", { name: "More", exact: true }).click()
  await page.getByRole("menuitem", { name: "Apply to site", exact: true }).click()

  await page.goto("/#/component/TactSwitch")
  const button = page.getByRole("switch", { name: "Notifications" }).first()
  await expect(button).toBeChecked()
  await expect(button).toHaveCSS("border-top-left-radius", "4px")
  await expect(button).toHaveCSS("box-shadow", "none")
  await button.press("Space")
  await expect(button).not.toBeChecked()
  await expect(button).toBeFocused()
  await expect(button).toHaveJSProperty("tagName", "BUTTON")
  expect(await button.evaluate((element) => element.matches(":focus-visible"))).toBe(true)
})

for (const scheme of ["light", "dark"]) {
  test(`date range picker fits a narrow viewport in Terminal and Bold (${scheme})`, async ({
    page
  }) => {
    await page.setViewportSize({ width: 320, height: 680 })

    for (const preset of ["terminal", "bold"]) {
      await page.goto(
        `/e2e.html?case=dialog&popup=TactDateRangePicker&preset=${preset}&scheme=${scheme}`
      )
      await page.getByTestId("fields").locator("button").last().click()

      const panel = page
        .locator('[data-ui-panel="dropdown"]')
        .filter({ has: page.getByRole("application") })
      const nextMonth = panel.getByRole("button", { name: /next/i })
      await expect(panel).toBeVisible()
      await nextMonth.press("Tab")
      await expect.poll(() => panel.locator(":focus-visible").count()).toBe(1)

      const styles = await panel.evaluate((element) => {
        const rect = element.getBoundingClientRect()
        const style = getComputedStyle(element)
        return {
          left: rect.left,
          right: rect.right,
          overflow: element.scrollWidth - element.clientWidth,
          radius: parseFloat(style.borderTopLeftRadius),
          shadow: style.boxShadow
        }
      })
      const shadowOffset = preset === "bold" ? 4 : 0
      expect(styles.left).toBeGreaterThanOrEqual(0)
      expect(styles.right + shadowOffset).toBeLessThanOrEqual(320)
      expect(styles.overflow).toBeLessThanOrEqual(1)
      if (preset === "terminal") {
        expect(styles.radius).toBe(0)
        await expect(nextMonth).toHaveCSS("border-top-left-radius", "0px")
      } else {
        expect(styles.shadow).toMatch(/4px 4px 0px/)
      }
    }
  })
}
