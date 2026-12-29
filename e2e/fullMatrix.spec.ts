import { expect, test } from "@playwright/test"
import {
  collectVisibleInteractiveNodeIds,
  findMissingFocusIndicators,
  freezeMotion,
  resolveTargetSchemes,
  resolveTargetThemes,
  runContrastAxe,
  setPseudoStates,
  switchTheme
} from "./matrixHelpers"

const ALL_THEMES = resolveTargetThemes()
const SCHEMES = resolveTargetSchemes()
const CHUNK_SIZE = 2

test.describe("100% component catalog × all themes × light/dark × interactive states", () => {
  test.describe.configure({ mode: "parallel" })

  for (const scheme of SCHEMES) {
    for (let start = 0; start < ALL_THEMES.length; start += CHUNK_SIZE) {
      const chunk = ALL_THEMES.slice(start, start + CHUNK_SIZE)
      test(`catalog [${chunk.join(", ")}]: default, hover, active & focus-visible (${scheme})`, async ({
        page
      }) => {
        test.setTimeout(240_000)
        await page.clock.setFixedTime(new Date("2026-06-15T12:00:00"))
        const cdp = await page.context().newCDPSession(page)
        await cdp.send("DOM.enable")
        await cdp.send("CSS.enable")

        await page.goto(`/e2e.html?case=catalog&theme=${chunk[0]}&scheme=${scheme}`)
        await expect(page.locator("section[data-component]")).not.toHaveCount(0, {
          timeout: 60_000
        })
        const plainCode = page.locator('[data-component="TactCodeBlock"] pre:not(.shiki)')
        await expect(plainCode).toHaveCount(0, { timeout: 30_000 })
        await freezeMotion(page)

        const nodeIds = await collectVisibleInteractiveNodeIds(page, cdp)

        for (const themeId of chunk) {
          await switchTheme(page, themeId, scheme)

          const defaultErrors = await runContrastAxe(page)
          expect(defaultErrors, `catalog default contrast [${themeId}/${scheme}]`).toEqual([])

          await setPseudoStates(cdp, nodeIds, ["hover"])
          const hoverErrors = await runContrastAxe(page, {
            include: ["[data-e2e-interactive='1']"]
          })
          expect(hoverErrors, `catalog :hover contrast [${themeId}/${scheme}]`).toEqual([])

          await setPseudoStates(cdp, nodeIds, ["active"])
          const activeErrors = await runContrastAxe(page, {
            include: ["[data-e2e-interactive='1']"]
          })
          expect(activeErrors, `catalog :active contrast [${themeId}/${scheme}]`).toEqual([])

          const missingFocus = await findMissingFocusIndicators(page, cdp, nodeIds)
          expect(
            missingFocus,
            `catalog missing :focus-visible indicator [${themeId}/${scheme}]`
          ).toEqual([])

          await setPseudoStates(cdp, nodeIds, ["focus", "focus-visible"])
          const focusErrors = await runContrastAxe(page, {
            include: ["[data-e2e-interactive='1']"]
          })
          expect(focusErrors, `catalog :focus-visible contrast [${themeId}/${scheme}]`).toEqual([])

          await setPseudoStates(cdp, nodeIds, [])
        }
      })
    }
  }
})
