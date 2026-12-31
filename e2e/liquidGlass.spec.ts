import { expect, type Locator, test } from "@playwright/test"
import { STUDIO_PREVIEW_UPDATE } from "../playground/src/components/themeStudio/previewProtocol"

test("Glass keeps the lens mounted during a drag and respects reduced motion", async ({ page }) => {
  await page.goto("/?theme-studio-preview")
  await expect(page.locator("main")).toBeVisible()
  await page.evaluate((type) => {
    window.postMessage(
      { type, theme: { preset: "glass" }, scene: "cards", scheme: "light" },
      location.origin
    )
  }, STUDIO_PREVIEW_UPDATE)
  const slider = page.getByRole("slider", { name: "Spend alert threshold" })
  const lens = slider.locator(".ui-glass-thumb")
  await expect(lens).toHaveCSS("backdrop-filter", /url\(/)
  await slider.scrollIntoViewIfNeeded()
  const filter = await lens.evaluate((el) => getComputedStyle(el).backdropFilter)
  const initial = await slider.getAttribute("aria-valuenow")
  await slider.hover()
  await page.mouse.down()
  await expect(lens).toHaveCSS("scale", "1")
  const rect = await slider.boundingBox()
  if (!rect) throw new Error("Missing slider geometry")
  await page.mouse.move(rect.x - 50, rect.y + rect.height / 2, { steps: 10 })
  await expect(slider).not.toHaveAttribute("aria-valuenow", initial!)
  await page.mouse.up()
  await expect(lens).toHaveCSS("scale", "0.58")
  await expect(lens).toHaveCSS("backdrop-filter", filter)
  await slider.press("ArrowRight")
  await expect(slider).toHaveCSS("outline-style", "solid")

  await page.emulateMedia({ reducedMotion: "reduce" })
  await slider.hover()
  await page.mouse.down()
  await expect(lens).toHaveCSS("scale", "0.58")
  await page.mouse.up()
})

test("Glass restores the slider lens when returning to Dashboard", async ({ page }) => {
  await page.goto("/?theme-studio-preview")
  await expect(page.locator("main")).toBeVisible()
  const show = async (scene: "application" | "cards") => {
    await page.evaluate(
      ({ type, scene }) => {
        window.postMessage(
          { type, theme: { preset: "glass" }, scene, scheme: "light" },
          location.origin
        )
      },
      { type: STUDIO_PREVIEW_UPDATE, scene }
    )
    await expect(page.locator(`[data-studio-scene="${scene}"]`)).toBeVisible()
  }
  await show("cards")
  const slider = page.getByRole("slider", { name: "Spend alert threshold" })
  const thumb = slider.locator(".ui-glass-thumb")
  await expect(thumb).toHaveCSS("backdrop-filter", /url\(/)
  await slider.press("ArrowRight")
  const value = await slider.getAttribute("aria-valuenow")
  await show("application")
  await expect(page.getByRole("heading", { name: "Sprint 14" })).toBeVisible()
  await show("cards")
  await expect(slider).toHaveAttribute("aria-valuenow", value!)
  await expect(thumb).toHaveCSS("backdrop-filter", /url\(/)
  await expect(page.getByRole("switch").first().locator(".ui-glass-thumb")).toBeVisible()
})

test("Glass studio tabs keep a visible fill as the optical layer moves and settles", async ({
  page
}) => {
  await page.goto("/#/themes")
  await page.getByTestId("studio-preset-select").click()
  await page.getByTestId("studio-preset-glass").click()
  const strip = page.getByTestId("studio-scene")
  const fill = strip.locator(".ui-glass-indicator")
  const optics = strip.locator(".ui-tab-optics")
  await expect(optics).toHaveCSS("backdrop-filter", /url\(/)
  await expect(optics).toHaveCSS("opacity", "0")
  await expect(strip.getByRole("tablist")).toHaveCSS("overflow", "visible")
  await expect.poll(() => fill.evaluate((el) => el.getAnimations().length)).toBe(0)
  const rest = await fill.evaluate((el) => getComputedStyle(el).backgroundColor)
  await fill.evaluate((el) => {
    el.addEventListener("transitionstart", (event) => {
      if ((event as TransitionEvent).propertyName !== "left") return
      const style = getComputedStyle(el)
      if (style.boxShadow !== "none" && style.transitionProperty.includes("background-color"))
        el.setAttribute("data-tested-fill", style.backgroundColor)
    })
  })
  await strip.getByRole("tab", { name: "Application" }).click()
  await expect(fill).toHaveAttribute("data-tested-fill", /.+/)
  await expect(fill).not.toHaveAttribute("data-ui-travelling", "")
  await expect(optics).toHaveCSS("opacity", "0")
  await expect(fill).toHaveCSS("background-color", rest)
  await expect(strip.getByRole("tab", { name: "Application" })).toHaveAttribute(
    "aria-selected",
    "true"
  )
})

for (const scheme of ["light", "dark"] as const) {
  test(`Glass controls, motion and portals in ${scheme}`, async ({ page }) => {
    await page.setViewportSize({ width: 650, height: 860 })
    await page.goto("/?theme-studio-preview")
    await expect(page.locator("main")).toBeVisible()
    const render = (preset: string, scene: "application" | "cards") =>
      page.evaluate(
        ({ type, preset, scene, scheme }) => {
          window.postMessage({ type, theme: { preset }, scene, scheme }, location.origin)
        },
        { type: STUDIO_PREVIEW_UPDATE, preset, scene, scheme }
      )
    await render("glass", "application")
    const button = (name: string) => page.getByRole("button", { name, exact: true })
    const lens = page.locator(".ui-mobile-lens")
    const pill = page.locator(".ui-glass-indicator")
    const left = (locator: Locator) => locator.evaluate((el) => el.getBoundingClientRect().left)
    await expect(lens).toBeVisible()
    await expect(lens).toHaveCSS("backdrop-filter", "none")
    const start = await left(lens)
    await lens.evaluate((el) => {
      el.addEventListener("transitionrun", () => {
        if (el.hasAttribute("data-ui-travelling"))
          el.setAttribute("data-tested-travel", getComputedStyle(el).backdropFilter)
      })
    })
    await button("Docs").click()
    await expect(lens).toHaveAttribute("data-tested-travel", /url\(/)
    await expect(lens).not.toHaveAttribute("data-ui-travelling", "")
    await expect.poll(() => left(lens)).toBeGreaterThan(start + 40)

    await page.setViewportSize({ width: 960, height: 860 })
    await expect(lens).toBeHidden()
    await expect(pill).toBeVisible()
    const tabStart = await left(pill)
    await expect(page.getByRole("tab", { name: "Docs" })).toHaveAttribute("aria-selected", "true")
    await page.getByRole("tab", { name: "Table" }).click()
    await expect.poll(() => left(pill)).toBeLessThan(tabStart - 40)
    await expect(page.getByRole("tab", { name: "Table" })).toHaveAttribute("aria-selected", "true")

    await button("New issue").click()
    await expect(page.locator("[data-ui-drawer]")).toHaveCSS("backdrop-filter", /blur/)
    await expect(page.locator("[data-ui-chip]").first()).toHaveCSS("background-image", "none")
    await page.keyboard.press("Escape")
    await expect(page.locator("[data-ui-drawer]")).toHaveCount(0)

    await render("glass", "cards")
    const toggle = page.getByRole("switch", { name: "Invoice failures" })
    await toggle.scrollIntoViewIfNeeded()
    await toggle.hover()
    await page.mouse.down()
    await expect(toggle.locator(".ui-glass-thumb")).toHaveCSS("scale", "1.28 1.24")
    await page.mouse.up()
    await expect(toggle).toHaveAttribute("aria-checked", "false")
    await expect(page.locator("[data-ui-card]").first()).toHaveCSS("backdrop-filter", "none")

    await button("Export CSV").click()
    await expect(page.locator("[data-ui-toast]")).toHaveCSS("backdrop-filter", /blur/)

    const more = button("More billing actions")
    await more.hover()
    await expect(page.locator("[data-ui-tooltip]")).toHaveCSS("backdrop-filter", /url\(/)
    const panel = page.locator('[data-ui-panel="dropdown"]')
    for (const trigger of [page.getByRole("combobox").first(), button("Quota details"), more]) {
      await trigger.click()
      await expect(panel).toHaveCSS("backdrop-filter", /url\(/)
      await page.keyboard.press("Escape")
      await expect(panel).toHaveCount(0)
    }

    await button("Create invoice").click()
    await expect(page.locator('[data-ui-panel="dialog"]')).toHaveCSS("backdrop-filter", /blur/)
    await page.keyboard.press("Escape")
    await expect(page.locator("[data-ui-modal]")).toHaveCount(0)

    await render("minimal", "cards")
    await expect(page.locator("filter[id^=tact-lg-]")).toHaveCount(0)
  })
}
