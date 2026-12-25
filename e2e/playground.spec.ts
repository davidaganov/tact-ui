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
