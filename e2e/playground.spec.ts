import { expect, type Page, test } from "@playwright/test"
import axe from "axe-core"
import { buildCatalog } from "../scripts/component-catalog.mjs"

const collectProblems = (page: Page) => {
  const problems: string[] = []
  page.on("console", (message) => {
    if (["error", "warning"].includes(message.type())) {
      problems.push(`${page.url()}: ${message.text()}`)
    }
  })
  page.on("pageerror", (error) => problems.push(`${page.url()}: ${error}`))
  return problems
}

test("every component page opens without errors", async ({ page }) => {
  test.setTimeout(90_000)
  const problems = collectProblems(page)
  for (const { name } of buildCatalog()) {
    await page.goto(`/#/component/${name}`)
    // The first one: some examples have a heading of their own
    await expect(page.getByRole("heading", { level: 1 }).first()).toHaveText(name)
  }
  expect(problems).toEqual([])
})

const findUnreadableText = async (page: Page) => {
  await page.addScriptTag({ content: axe.source })
  return page.evaluate(async () => {
    const engine = (window as Window & { axe?: typeof axe }).axe!
    const { violations } = await engine.run(document, { runOnly: ["color-contrast"] })
    return violations.flatMap(({ nodes }) => nodes.map(({ html }) => html))
  })
}

test("the pages of the playground are readable and free of errors", async ({ page }) => {
  test.setTimeout(60_000)
  const problems = collectProblems(page)
  for (const [route, heading] of [
    ["themes", "Themes"],
    ["components", "Components"],
    ["component/UiButton", "UiButton"]
  ]) {
    await page.goto(`/#/${route}`)
    await expect(page.locator("main h1").first()).toHaveText(heading!)
    // Repeated, because the highlight of the active tab and the examples slide into place first
    await expect
      .poll(() => findUnreadableText(page), { message: route, timeout: 15_000 })
      .toEqual([])
  }
  expect(problems).toEqual([])
})
