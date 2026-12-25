import { expect, test } from "@playwright/test"
import { buildCatalog } from "../scripts/component-catalog.mjs"

test("every component page opens without errors", async ({ page }) => {
  test.setTimeout(90_000)
  const problems: string[] = []
  page.on("console", (message) => {
    if (["error", "warning"].includes(message.type())) {
      problems.push(`${page.url()}: ${message.text()}`)
    }
  })
  page.on("pageerror", (error) => problems.push(`${page.url()}: ${error}`))

  for (const { name } of buildCatalog()) {
    await page.goto(`/#/component/${name}`)
    // The first one: some examples have a heading of their own
    await expect(page.getByRole("heading", { level: 1 }).first()).toHaveText(name)
  }
  expect(problems).toEqual([])
})

test("the phone demo keeps the selected dial code visible on mobile", async ({ page }) => {
  await page.goto("/#/component/TactPhoneInput")
  await page.getByRole("button", { name: "Mobile", exact: true }).click()
  const preview = page.frameLocator('iframe[title="TactPhoneInput preview"]')
  const trigger = preview.locator("button[aria-haspopup='dialog']")
  await trigger.click()
  await preview.getByRole("button", { name: "DE +49" }).click()
  await expect(trigger).toHaveText("+49")
  await expect(preview.getByRole("textbox", { name: "Phone" })).toBeVisible()
})

test("the floating input label stays above the entered value after blur", async ({ page }) => {
  await page.goto("/#/component/TactInput")
  const input = page.getByRole("textbox", { name: "Name", exact: true }).first()
  await page.getByRole("button", { name: "floating", exact: true }).first().click()
  await expect(input).toBeVisible()
  const label = page.locator(".floating-label").first()
  const labelOffset = () =>
    label.evaluate(
      (el) => el.getBoundingClientRect().top - el.parentElement!.getBoundingClientRect().top
    )
  const restingTop = await labelOffset()
  await label.click()
  await expect(input).toBeFocused()
  await expect.poll(labelOffset).toBeLessThan(restingTop - 3)
  await input.fill("Studio")
  await input.blur()
  await expect.poll(labelOffset).toBeLessThan(restingTop - 3)
})

test("the filter bar uses a shared control height", async ({ page }) => {
  await page.goto("/#/component/TactFilterBar")
  const search = page.getByRole("textbox", { name: "Search projects..." })
  const filter = page.getByRole("combobox", { name: "Team" })
  const action = page.getByRole("button", { name: "New project" })
  await expect(search).toBeVisible()
  const height = (await search.boundingBox())!.height
  expect((await filter.boundingBox())!.height).toBe(height)
  expect((await action.boundingBox())!.height).toBe(height)
})

test("the app shell sidebar fills the desktop preview", async ({ page }) => {
  await page.goto("/#/component/TactAppShell")
  const preview = page.frameLocator('iframe[title="TactAppShell preview"]')
  const sidebar = preview.getByRole("navigation")
  await expect(sidebar).toBeVisible()
  const viewportHeight = await preview.locator("body").evaluate(() => innerHeight)
  expect((await sidebar.boundingBox())!.height).toBeGreaterThanOrEqual(viewportHeight - 1)
})
