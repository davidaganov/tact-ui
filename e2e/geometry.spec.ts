import { expect, type Page, test } from "@playwright/test"
import axe from "axe-core"

const PRESETS = ["minimal", "soft", "glass", "studio", "terminal", "bold", "native"] as const

const assertGeometry = async (page: Page, contextLabel: string) => {
  const metrics = await page.evaluate(() => {
    const docOverflow = document.documentElement.scrollWidth - document.documentElement.clientWidth

    const clippedTabs: string[] = []
    for (const list of document.querySelectorAll<HTMLElement>('[role="tablist"]')) {
      const listRect = list.getBoundingClientRect()
      if (listRect.width === 0) continue
      for (const tab of list.querySelectorAll<HTMLElement>('[role="tab"]')) {
        const tabRect = tab.getBoundingClientRect()
        if (tabRect.right > listRect.right + 1.5 || tabRect.left < listRect.left - 1.5) {
          clippedTabs.push(
            `${tab.textContent?.trim()}: tab(${tabRect.left.toFixed(1)}..${tabRect.right.toFixed(1)}) vs list(${listRect.left.toFixed(1)}..${listRect.right.toFixed(1)})`
          )
        }
      }
    }

    const headerActionHeights: number[] = []
    const mainH1 = document.querySelector("main h1")
    const headerBar = document.querySelector(".studio-actions") ?? mainH1?.closest(".border-b")
    if (headerBar) {
      for (const btn of headerBar.querySelectorAll<HTMLElement>("button")) {
        const h = Math.round(btn.getBoundingClientRect().height)
        if (h > 0) headerActionHeights.push(h)
      }
    }

    return { docOverflow, clippedTabs, headerActionHeights }
  })

  expect(metrics.docOverflow, `${contextLabel}: horizontal overflow`).toBeLessThanOrEqual(1)
  expect(metrics.clippedTabs, `${contextLabel}: clipped tabs`).toEqual([])

  if (metrics.headerActionHeights.length >= 2) {
    const minH = Math.min(...metrics.headerActionHeights)
    const maxH = Math.max(...metrics.headerActionHeights)
    expect(
      maxH - minH,
      `${contextLabel}: header controls misaligned (${metrics.headerActionHeights.join(", ")})`
    ).toBeLessThanOrEqual(1)
  }
}

test.describe("Playground real-browser geometry & layout audit (all presets × modes)", () => {
  test("all 8 presets applied to site pass desktop light, desktop dark, and mobile preview", async ({
    page
  }) => {
    test.setTimeout(90_000)
    const pageErrors: string[] = []
    page.on("pageerror", (err) => pageErrors.push(err.message))

    await page.goto("/#/themes")
    const studio = page.getByTestId("theme-studio")
    const frame = studio.getByTestId("studio-preview").locator("iframe").contentFrame()
    const scene = frame.locator("main[data-studio-scene]")
    await expect(studio).toBeVisible()
    await expect(scene.getByText("Monthly revenue")).toBeVisible({ timeout: 20_000 })
    const site = page.locator("header").first()
    const themeToggle = site.getByRole("button", { name: /Dark theme|Light theme/ })
    const mobileToggle = studio.getByTestId("studio-viewport")
    const readPrimary = (locator: typeof scene) =>
      locator.evaluate((el) => getComputedStyle(el).getPropertyValue("--ui-primary").trim())
    const assertFrameFits = async (label: string, mobile: boolean) => {
      const metrics = await scene.evaluate((el) => {
        const doc = el.ownerDocument.documentElement
        return { width: doc.clientWidth, overflow: doc.scrollWidth - doc.clientWidth }
      })
      expect(metrics.overflow, label + ": iframe horizontal overflow").toBeLessThanOrEqual(1)
      if (mobile) expect(metrics.width, label + ": real phone width").toBeLessThanOrEqual(390)
      else expect(metrics.width, label + ": real desktop width").toBeGreaterThan(600)
    }

    for (const preset of PRESETS) {
      const presetPicker = studio.getByTestId("studio-preset-select")
      await presetPicker.click()
      await page.getByTestId("studio-preset-" + preset).click()
      await expect(presetPicker).toContainText(new RegExp(preset, "i"))
      await studio.getByRole("button", { name: "More", exact: true }).click()
      await page.getByRole("menuitem", { name: "Apply to site", exact: true }).click()
      await expect
        .poll(() =>
          page.evaluate(
            () => JSON.parse(localStorage.getItem("tact-ui:site-theme:v1") ?? "{}").preset
          )
        )
        .toBe(preset)
      const previewPrimary = await readPrimary(scene)
      expect(previewPrimary).not.toBe("")
      await expect.poll(() => readPrimary(site)).toBe(previewPrimary)

      await assertGeometry(page, preset + " / desktop / light")
      await assertFrameFits(preset + " / desktop / light", false)

      await themeToggle.click()
      await studio.getByTestId("studio-dark").click()
      await expect(scene).toHaveAttribute("data-preview-scheme", "dark")
      await assertGeometry(page, preset + " / desktop / dark")
      await assertFrameFits(preset + " / desktop / dark", false)

      await mobileToggle.click()
      await assertGeometry(page, preset + " / mobile / dark")
      await assertFrameFits(preset + " / mobile / dark", true)

      await mobileToggle.click()
      await studio.getByTestId("studio-light").click()
      await expect(scene).toHaveAttribute("data-preview-scheme", "light")
      await themeToggle.click()
    }

    expect(pageErrors).toEqual([])
  })
})

test("segmented tabs keep a bordered, centered indicator at both ends", async ({ page }) => {
  await page.goto("/e2e.html?case=segmented&preset=terminal")
  const strip = page.getByRole("tablist")
  const pill = strip.locator(":scope > span")
  await expect(strip).toHaveCSS("border-left-width", "1px")
  await expect(pill).toHaveCSS("border-left-width", "1px")
  for (const index of [0, 1]) {
    await strip.getByRole("tab").nth(index).click()
    await expect
      .poll(() =>
        pill.evaluate((el, first) => {
          const rect = el.getBoundingClientRect()
          const root = el.parentElement!.getBoundingClientRect()
          const tab = el
            .parentElement!.querySelector('[aria-selected="true"]')!
            .getBoundingClientRect()
          const inset = rect.top - root.top
          const edge = first ? rect.left - root.left : root.right - rect.right
          return Math.max(
            Math.abs(inset - (root.bottom - rect.bottom)),
            Math.abs(inset - edge),
            Math.abs(rect.left - tab.left),
            Math.abs(rect.right - tab.right)
          )
        }, index === 0)
      )
      .toBeLessThan(0.05)
  }
})

test("segmented tabs keep whole pixel gaps at 125% display scaling", async ({
  playwright,
  baseURL
}) => {
  const browser = await playwright.chromium.launch({ args: ["--force-device-scale-factor=1.25"] })
  try {
    const page = await browser.newPage({
      baseURL,
      viewport: null,
      deviceScaleFactor: undefined,
      isMobile: undefined
    })
    await page.goto("/e2e.html?case=segmented&preset=terminal")
    expect(await page.evaluate(() => devicePixelRatio)).toBe(1.25)
    const gaps = await page
      .getByRole("tablist")
      .locator(":scope > span")
      .evaluate((el) => {
        const root = el.parentElement!.getBoundingClientRect()
        const pill = el.getBoundingClientRect()
        return [pill.top - root.top, root.bottom - pill.bottom].map((gap) => gap * devicePixelRatio)
      })
    const expected = Math.round(gaps[0]!)
    expect(expected).toBeGreaterThan(0)
    for (const gap of gaps) expect(gap).toBeCloseTo(expected, 2)
  } finally {
    await browser.close()
  }
})

test("Playground fits a 375px viewport and keeps controls usable", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  for (const route of ["themes", "components", "component/TactButton"]) {
    await page.goto("/#/" + route)
    await expect(page.locator("main h1").first()).toBeVisible()
    await assertGeometry(page, route)
    const headerFits = await page
      .locator("header")
      .first()
      .evaluate((header) => header.scrollWidth <= header.clientWidth)
    expect(headerFits, route).toBe(true)
  }

  const toggle = page.getByRole("switch", { name: "disabled" })
  await expect(toggle).toBeVisible()
  const fits = await toggle.evaluate((track) => {
    const label = track.parentElement?.querySelector("label")
    return !!label && track.getBoundingClientRect().right <= label.getBoundingClientRect().left
  })
  expect(fits).toBe(true)
})

test("dashboard preview has readable text in both color schemes", async ({ page }) => {
  await page.goto("/#/themes")
  const iframe = page.getByTestId("studio-preview").locator("iframe")
  const preview = iframe.contentFrame().locator("main[data-studio-scene]")
  await expect(preview).toBeVisible()
  const frame = await (await iframe.elementHandle())!.contentFrame()
  expect(frame).not.toBeNull()
  await frame!.addScriptTag({ content: axe.source })
  for (const scheme of ["light", "dark"]) {
    await page.getByTestId("studio-" + scheme).click()
    await expect(preview).toHaveAttribute("data-preview-scheme", scheme)
    const violations = await preview.evaluate(async (element) => {
      const engine = (window as unknown as { axe: typeof axe }).axe
      const result = await engine.run(element, { runOnly: ["color-contrast"] })
      return result.violations.flatMap((violation) =>
        violation.nodes.map((node) => node.failureSummary)
      )
    })
    expect(violations, scheme).toEqual([])
  }
})

test("invalid imports leave the current theme usable", async ({ page }) => {
  await page.goto("/#/themes")
  const file = page.getByTestId("studio-import")
  const upload = (theme: Record<string, unknown>) =>
    file.setInputFiles({
      name: "theme.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(theme))
    })
  const preset = page.getByTestId("studio-preset-select")
  const accent = page.getByTestId("studio-accent")
  await expect(preset).toContainText(/soft/i)
  const previousAccent = await accent.inputValue()
  await upload({ preset: "studio", accent: "#9345a2", density: "typo" })
  await expect(page.getByText("Invalid or unsupported theme file")).toBeVisible()
  await expect(preset).toContainText(/soft/i)
  await expect(accent).toHaveValue(previousAccent)
  await upload({ preset: "studio", accent: "#9345a2", density: "compact" })
  await expect(preset).toContainText(/studio/i)
  await expect(accent).toHaveValue("#9345a2")
})
