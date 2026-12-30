import { expect, test } from "@playwright/test"
import { readFile } from "node:fs/promises"
import { diagramSamples } from "../playground/src/diagramSamples"

test("six diagram types, scoped themes, Markdown and export", async ({ page }) => {
  test.setTimeout(180000)
  await page.goto("/e2e.html?case=addon-diagrams")
  const diagrams = page.locator("[data-diagram]")
  const first = diagrams.first()
  const source = page.getByLabel("Source", { exact: true })
  await expect(diagrams).toHaveCount(2, { timeout: 45000 })
  await expect(page.locator("[data-diagram] img")).toHaveCount(2, { timeout: 60000 })
  const svgs = await page
    .locator("[data-diagram] img")
    .evaluateAll(async (els) =>
      Promise.all(els.map((el) => fetch((el as HTMLImageElement).src).then((r) => r.text())))
    )
  expect(svgs[0].match(/<svg[^>]* id="([^"]+)"/)?.[1]).not.toBe(
    svgs[1].match(/<svg[^>]* id="([^"]+)"/)?.[1]
  )
  for (const svg of svgs) expect(svg).toMatch(/<rect class="background" style="opacity: 1;/)
  const ink = svgs.map((svg) => parseInt(svg.match(/fill:#([a-f0-9]{2})/i)![1], 16))
  expect(ink[0]).toBeLessThan(100)
  expect(ink[1]).toBeGreaterThan(150)
  const oldUrl = await first.locator("img").getAttribute("src")
  await first.evaluate((el) => el.closest("[data-theme]")?.setAttribute("data-theme", "dark"))
  await expect(first.locator("img")).not.toHaveAttribute("src", oldUrl!)
  await expect(first.locator("img")).toBeVisible()
  await page.getByText("Finish fence").click()
  await expect(diagrams.nth(2).locator("img")).toBeVisible({ timeout: 15000 })
  for (const [kind, sample] of Object.entries(diagramSamples)) {
    await source.fill(sample)
    await expect
      .poll(
        async () =>
          first.evaluate(
            (el) =>
              el.querySelector("[role=alert]")?.textContent ||
              !!el.querySelector("img")?.naturalWidth
          ),
        { message: kind, timeout: 20000 }
      )
      .toBe(true)
  }
  const view = first.locator("[data-diagram-view]")
  await view.press("+")
  await expect(first).toContainText("125%")
  await view.press("0")
  await expect(first).toContainText("100%")
  const dialog = page.getByRole("dialog")
  for (const method of ["button", "escape"]) {
    await first.getByLabel("Expand").click()
    await expect(dialog).toBeVisible()
    await dialog.evaluate((el) => {
      el.addEventListener(
        "animationend",
        (event) => {
          if (event.target === el && el.getAttribute("data-state") === "closed")
            document.body.dataset.diagramClosed = "true"
        },
        { capture: true }
      )
      delete document.body.dataset.diagramClosed
    })
    if (method === "button") await dialog.getByLabel("Close").click()
    else await page.keyboard.press("Escape")
    await expect(page.locator("body")).toHaveAttribute("data-diagram-closed", "true")
    await expect(dialog).toHaveCount(0)
  }
  for (const format of ["SVG", "PNG"]) {
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      first.getByText(format, { exact: true }).click()
    ])
    const bytes = await readFile(await download.path())
    expect(bytes.length).toBeGreaterThan(200)
    if (format === "SVG") expect(bytes.toString()).toContain("<svg")
    else expect(bytes.toString("ascii", 1, 4)).toBe("PNG")
  }
  await source.fill("flowchart LR\nA --> [")
  await expect(first.getByRole("alert")).toContainText(/line|parse/i)
  await source.fill('flowchart LR\nclick A "https://example.com"')
  await expect(first.getByRole("alert")).toContainText("disabled")
  await source.fill(diagramSamples.Flowchart)
  await page.getByText("Toggle", { exact: true }).click()
  await expect(diagrams).toHaveCount(0)
  await expect(
    page.locator('body > div > div[id^="dtactDiagram"],body > svg[id^="tactDiagram"]')
  ).toHaveCount(0)
})
