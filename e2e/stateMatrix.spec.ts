import { expect, test } from "@playwright/test"
import {
  collectVisibleInteractiveNodeIds,
  findMissingFocusIndicators,
  freezeMotion,
  resolveTargetSchemes,
  resolveTargetThemes,
  runContrastAxe,
  runFullAxe,
  setPseudoStates,
  switchTheme
} from "./matrixHelpers"

const ALL_THEMES = resolveTargetThemes()
const SCHEMES = resolveTargetSchemes()

test.describe("all themes × light/dark × interactive states (fast)", () => {
  test.describe.configure({ mode: "parallel" })

  for (const scheme of SCHEMES) {
    test(`states & gallery: default, hover, active, focus-visible & a11y across all ${ALL_THEMES.length} themes (${scheme})`, async ({
      page
    }) => {
      test.setTimeout(180_000)
      const cdp = await page.context().newCDPSession(page)
      await cdp.send("DOM.enable")
      await cdp.send("CSS.enable")

      for (const scenario of ["states", "gallery"] as const) {
        await page.goto(`/e2e.html?case=${scenario}&theme=${ALL_THEMES[0]}&scheme=${scheme}`)
        await expect(page.locator("main")).toBeVisible()
        await freezeMotion(page)

        for (const themeId of ALL_THEMES) {
          await switchTheme(page, themeId, scheme)
          const nodeIds = await collectVisibleInteractiveNodeIds(page, cdp)

          const a11yErrors = await runFullAxe(page)
          expect(a11yErrors, `${scenario} default a11y [${themeId}/${scheme}]`).toEqual([])

          await setPseudoStates(cdp, nodeIds, ["hover"])
          const hoverErrors = await runContrastAxe(page)
          expect(hoverErrors, `${scenario} :hover contrast [${themeId}/${scheme}]`).toEqual([])

          await setPseudoStates(cdp, nodeIds, ["active"])
          const activeErrors = await runContrastAxe(page)
          expect(activeErrors, `${scenario} :active contrast [${themeId}/${scheme}]`).toEqual([])

          const missingFocus = await findMissingFocusIndicators(page, cdp, nodeIds)
          expect(
            missingFocus,
            `${scenario} missing :focus-visible indicator [${themeId}/${scheme}]`
          ).toEqual([])

          await setPseudoStates(cdp, nodeIds, ["focus", "focus-visible"])
          const focusErrors = await runContrastAxe(page)
          expect(focusErrors, `${scenario} :focus-visible contrast [${themeId}/${scheme}]`).toEqual(
            []
          )

          await setPseudoStates(cdp, nodeIds, [])
        }
      }
    })
  }
})
