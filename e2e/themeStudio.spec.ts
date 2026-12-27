import { expect, type Locator, type Page, test } from "@playwright/test"
import { readFile } from "node:fs/promises"

const nextAccent = "#28559f"
const laterAccent = "#744a2b"
const frames = (page: Page) => page.getByTestId("studio-preview").locator("iframe")
const preview = (page: Page, index = 0) => frames(page).nth(index).contentFrame()
const scene = (page: Page, index = 0) => preview(page, index).locator("main[data-studio-scene]")

const primaryToken = (locator: Locator) =>
  locator.evaluate((element) => getComputedStyle(element).getPropertyValue("--ui-primary").trim())

const setAccent = async (page: Page, color: string) => {
  const input = page.getByTestId("studio-accent")
  await input.fill(color)
  await input.press("Tab")
}

test.beforeEach(async ({ page }) => {
  await page.goto("/#/themes")
  await expect(page.getByTestId("theme-studio")).toBeVisible()
  await expect(scene(page)).toBeVisible()
})

test("applies an accent to the real preview, supports exact undo and redo, and restores it after reload", async ({
  page
}) => {
  const initial = await primaryToken(scene(page))
  expect(initial).not.toBe("")
  expect(initial).not.toContain(nextAccent)

  await setAccent(page, nextAccent)
  await expect.poll(() => primaryToken(scene(page))).toContain(nextAccent)
  const changed = await primaryToken(scene(page))
  await page.getByTestId("studio-undo").click()
  await expect.poll(() => primaryToken(scene(page))).toBe(initial)
  await page.getByTestId("studio-redo").click()
  await expect.poll(() => primaryToken(scene(page))).toBe(changed)

  await page.reload()
  await expect(page.getByTestId("studio-accent")).toHaveValue(nextAccent)
  await expect.poll(() => primaryToken(scene(page))).toBe(changed)
})

test("switches scene and scheme independently and uses a real phone-size iframe", async ({
  page
}) => {
  const chooseScene = (name: string) =>
    page.getByTestId("studio-scene").getByRole("tab", { name, exact: true })
  await chooseScene("Dashboard").click()
  await expect(preview(page).getByRole("heading", { name: "Overview", exact: true })).toBeVisible()
  const desktopWidth = await scene(page).evaluate((el) => el.ownerDocument.defaultView!.innerWidth)
  expect(desktopWidth).toBeGreaterThan(600)

  await page.getByTestId("studio-dark").click()
  await expect(scene(page)).toHaveAttribute("data-preview-scheme", "dark")
  await chooseScene("Application").click()
  await expect(scene(page)).toHaveAttribute("data-studio-scene", "application")
  await expect(scene(page)).toHaveAttribute("data-preview-scheme", "dark")

  await page.getByTestId("studio-viewport").click()
  const viewportWidth = () => scene(page).evaluate((el) => el.ownerDocument.defaultView!.innerWidth)
  await expect.poll(viewportWidth).toBeLessThanOrEqual(430)
  expect(await viewportWidth()).toBeGreaterThanOrEqual(320)
  await expect
    .poll(async () => (await frames(page).first().boundingBox())?.width ?? 0)
    .toBeCloseTo(await viewportWidth(), 0)
  await page.getByTestId("studio-light").click()
  await expect(scene(page)).toHaveAttribute("data-preview-scheme", "light")
  await expect(scene(page)).toHaveAttribute("data-studio-scene", "application")
  await expect.poll(viewportWidth).toBeLessThanOrEqual(430)
})

test("compares the same dashboard without leaking edits or teleported dialogs to the other theme", async ({
  page
}) => {
  await page
    .getByTestId("studio-scene")
    .getByRole("tab", { name: "Dashboard", exact: true })
    .click()
  await page.getByTestId("studio-compare").click()
  await expect(frames(page)).toHaveCount(2)
  await expect(page.getByTestId("theme-studio").locator("select")).toHaveCount(0)

  const current = preview(page)
  const reference = preview(page, 1)
  for (const frame of [current, reference]) {
    await expect(frame.getByRole("heading", { name: "Overview", exact: true })).toBeVisible()
  }
  const referenceAccent = await primaryToken(scene(page, 1))
  expect(referenceAccent).not.toBe("")

  await setAccent(page, laterAccent)
  await expect.poll(() => primaryToken(scene(page))).toContain(laterAccent)
  const currentAccent = await primaryToken(scene(page))
  expect(currentAccent).not.toBe(referenceAccent)
  await expect.poll(() => primaryToken(scene(page, 1))).toBe(referenceAccent)

  await current.getByRole("button", { name: "New report", exact: true }).click()
  const currentDialog = current.getByRole("dialog", { name: "New report", exact: true })
  const referenceDialog = reference.getByRole("dialog", { name: "New report", exact: true })
  await expect(currentDialog).toBeVisible()
  await expect.poll(() => primaryToken(currentDialog)).toBe(currentAccent)
  await expect(referenceDialog).toBeHidden()

  await page.keyboard.press("Escape")
  await expect(currentDialog).toBeHidden()
  await reference.getByRole("button", { name: "New report", exact: true }).click()
  await expect(referenceDialog).toBeVisible()
  await expect.poll(() => primaryToken(referenceDialog)).toBe(referenceAccent)
  await expect(currentDialog).toBeHidden()
})

test("downloads JSON and imports it through the file picker to recreate the preview", async ({
  page
}) => {
  await setAccent(page, nextAccent)
  await expect.poll(() => primaryToken(scene(page))).toContain(nextAccent)
  const exportedAccent = await primaryToken(scene(page))

  await page.getByTestId("studio-export").click()
  const dialog = page.getByRole("dialog", { name: "Export theme" })
  await dialog.getByRole("tab", { name: "JSON", exact: true }).click()
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    dialog.getByRole("button", { name: "Download", exact: true }).click()
  ])
  expect(download.suggestedFilename()).toMatch(/\.json$/i)
  const path = await download.path()
  expect(path).not.toBeNull()
  const buffer = await readFile(path!)
  expect(JSON.parse(buffer.toString("utf8"))).toMatchObject({
    version: 2,
    overrides: { accent: nextAccent }
  })
  await dialog.getByRole("button", { name: "Close", exact: true }).click()
  await expect(dialog).toBeHidden()

  await setAccent(page, laterAccent)
  await expect.poll(() => primaryToken(scene(page))).toContain(laterAccent)
  await page.getByTestId("studio-import").setInputFiles({
    name: download.suggestedFilename(),
    mimeType: "application/json",
    buffer
  })
  await expect(page.getByTestId("studio-accent")).toHaveValue(nextAccent)
  await expect.poll(() => primaryToken(scene(page))).toBe(exportedAccent)
})

test("retains a button-only shape through a preset change and can reset that override", async ({
  page
}) => {
  const button = preview(page).getByRole("button", { name: "New report", exact: true })
  const radius = () => button.evaluate((el) => getComputedStyle(el).borderTopLeftRadius)
  const inputRadius = () =>
    scene(page).evaluate((el) => getComputedStyle(el).getPropertyValue("--ui-input-radius").trim())
  const before = await radius()
  expect(before).not.toBe("9999px")
  const originalInput = await inputRadius()
  expect(originalInput).not.toBe("")

  const shape = page.getByTestId("studio-button-shape")
  const openShape = async () => {
    await page.getByRole("tab", { name: "Other", exact: true }).click()
    const disclosure = page.getByRole("button", { name: "Component overrides", exact: true })
    if ((await disclosure.getAttribute("aria-expanded")) !== "true") await disclosure.click()
    await expect(shape).toBeVisible()
    await shape.click()
  }
  await openShape()
  await page.getByTestId("studio-button-shape-full").click()
  await expect.poll(radius).toBe("9999px")
  await expect.poll(inputRadius).toBe(originalInput)

  await page.getByTestId("studio-preset-select").click()
  await page.getByTestId("studio-preset-paper").click()
  await page.getByRole("button", { name: "Keep overrides", exact: true }).click()
  await expect(page.getByTestId("studio-preset-select")).toContainText(/paper/i)
  await expect.poll(radius).toBe("9999px")

  await openShape()
  await expect(page.getByTestId("studio-button-shape-full")).toHaveAttribute(
    "aria-selected",
    "true"
  )
  await page.getByTestId("studio-button-shape-inherit").click()
  await expect.poll(radius).not.toBe("9999px")
})

test("the phone editor switches panes by keyboard without losing the current draft", async ({
  page
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const studio = page.getByTestId("theme-studio")
  const editTab = studio.getByRole("button", { name: "Edit theme", exact: true })
  const previewTab = studio.getByRole("button", { name: "Preview", exact: true })
  await expect(editTab).toHaveAttribute("aria-pressed", "true")
  await expect(page.getByTestId("studio-preview")).toBeHidden()

  await setAccent(page, nextAccent)
  await previewTab.focus()
  await previewTab.press("Space")
  await expect(previewTab).toHaveAttribute("aria-pressed", "true")
  await expect(page.getByTestId("studio-accent")).toBeHidden()
  await expect(preview(page).getByRole("heading", { name: "Overview", exact: true })).toBeVisible()
  await expect.poll(() => primaryToken(scene(page))).toContain(nextAccent)

  await editTab.focus()
  await editTab.press("Enter")
  await expect(editTab).toHaveAttribute("aria-pressed", "true")
  await expect(page.getByTestId("studio-accent")).toHaveValue(nextAccent)
})

test("the controls panel exposes only kit selectors and supports choosing a preset from the keyboard", async ({
  page
}) => {
  const controls = page.getByTestId("studio-controls")
  const preset = controls.getByTestId("studio-preset-select")
  await expect(controls.locator("select")).toHaveCount(0)
  await expect(preset).toHaveAttribute("aria-haspopup", "dialog")
  await expect(preset).toContainText(/soft/i)
  const previousAccent = await primaryToken(scene(page))
  await preset.focus()
  await preset.press("Enter")
  const search = page.getByRole("textbox", { name: "Search themes..." })
  await expect(search).toBeFocused()
  await page.keyboard.type("native")
  const native = page.getByTestId("studio-preset-native")
  await expect(native).toBeVisible()
  await page.keyboard.press("ArrowDown")
  await expect(native).toBeFocused()
  await page.keyboard.press("Enter")
  await expect(preset).toContainText(/native/i)
  await expect.poll(() => primaryToken(scene(page))).not.toBe(previousAccent)

  await controls.getByRole("tab", { name: "Other", exact: true }).click()
  const shape = controls.getByTestId("studio-button-shape")
  const disclosure = controls.getByRole("button", { name: "Component overrides", exact: true })
  if ((await disclosure.getAttribute("aria-expanded")) !== "true") await disclosure.click()
  await expect(shape).toHaveAttribute("role", "combobox")
  await expect(controls.locator("select")).toHaveCount(0)
})

test("fills the browser below navigation and keeps preview scrolling independent", async ({
  page
}) => {
  await page.setViewportSize({ width: 1760, height: 560 })
  const studio = page.getByTestId("theme-studio")
  const settings = studio.locator(".studio-settings")
  const nav = (await page.locator("header").first().boundingBox())!
  await expect
    .poll(() => studio.boundingBox())
    .toEqual({
      x: 0,
      y: nav.y + nav.height,
      width: 1760,
      height: 560 - nav.y - nav.height
    })

  const settingsBefore = await settings.boundingBox()
  const settingsScrollBefore = await settings.evaluate((el) => el.scrollTop)
  const viewport = scene(page)
    .locator("[data-studio-preview-scroll] [data-reka-scroll-area-viewport]")
    .first()
  const previewScroll = () => viewport.evaluate((el) => el.scrollTop)
  expect(await previewScroll()).toBe(0)
  await viewport.hover()
  await page.mouse.wheel(0, 400)
  await expect.poll(previewScroll).toBeGreaterThan(0)
  expect(await settings.boundingBox()).toEqual(settingsBefore)
  expect(await settings.evaluate((el) => el.scrollTop)).toBe(settingsScrollBefore)
  expect(await page.evaluate(() => document.scrollingElement!.scrollTop)).toBe(0)

  await page.setViewportSize({ width: 390, height: 844 })
  const noHorizontalOverflow = () =>
    page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
  await expect.poll(noHorizontalOverflow).toBe(true)
  await studio.getByRole("button", { name: "Preview", exact: true }).click()
  await expect(scene(page)).toBeVisible()
  await expect.poll(noHorizontalOverflow).toBe(true)

  await page.setViewportSize({ width: 1760, height: 560 })
  for (const [route, heading] of [
    ["components", /^Components$/],
    ["component/TactButton", /^TactButton$/]
  ] as const) {
    await page.goto("/#/" + route)
    await expect(studio).toHaveCount(0)
    await expect(page.getByRole("heading", { level: 1, name: heading }).first()).toBeVisible()
    const main = (await page.getByRole("main").first().boundingBox())!
    expect(main.x).toBeGreaterThan(0)
    expect(main.width).toBeLessThan(1760)
  }
})
