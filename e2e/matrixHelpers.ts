import { type CDPSession, type Page } from "@playwright/test"
import axe from "axe-core"
import { uiThemeCatalog } from "../src/lib/curatedThemes"

export const resolveTargetThemes = (): string[] => {
  const all = uiThemeCatalog.map((entry) => entry.id)
  const raw = process.env.TACT_THEME?.trim()
  if (!raw) return all
  const requested = raw
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean)
  const unknown = requested.filter((id) => !all.includes(id))
  if (unknown.length) {
    throw new Error(`Unknown TACT_THEME: ${unknown.join(", ")}. Valid themes: ${all.join(", ")}`)
  }
  return requested
}

export const resolveTargetSchemes = (): readonly ("light" | "dark")[] => {
  const raw = process.env.TACT_SCHEME?.trim().toLowerCase()
  if (raw === "light" || raw === "dark") return [raw]
  return ["light", "dark"] as const
}

export const INTERACTIVE_SELECTOR = [
  "button:not(:disabled):not([aria-disabled='true'])",
  "a[href]:not([aria-disabled='true'])",
  "input:not(:disabled):not([type='hidden'])",
  "textarea:not(:disabled)",
  "select:not(:disabled)",
  "[role='tab']:not([aria-disabled='true'])",
  "[role='switch']:not([aria-disabled='true'])",
  "[role='checkbox']:not([aria-disabled='true'])",
  "[role='radio']:not([aria-disabled='true'])",
  "[role='combobox']:not([aria-disabled='true'])",
  "[role='option']:not([aria-disabled='true'])",
  "[role='menuitem']:not([aria-disabled='true'])"
].join(", ")

const AXE_RULES: axe.RunOptions["rules"] = {
  region: { enabled: false },
  "page-has-heading-one": { enabled: false },
  "heading-order": { enabled: false },
  "aria-hidden-focus": { enabled: false }
}

const injectAxe = async (page: Page) => {
  const hasAxe = await page.evaluate(() => Boolean((window as Window & { axe?: unknown }).axe))
  if (!hasAxe) {
    await page.addScriptTag({ content: axe.source })
  }
}

export const freezeMotion = async (page: Page) => {
  await page.addStyleTag({
    content: [
      "*, *::before, *::after { transition-duration: 0s !important; animation-duration: 0s !important; }",
      ".ui-background, [data-ui-gradient] { background-image: none !important; }"
    ].join("\n")
  })
}

export const switchTheme = async (page: Page, themeId: string, scheme: "light" | "dark") => {
  await page.evaluate(
    ({ id, mode }) => {
      ;(
        window as Window & { __tactSetTheme?: (t: string, m: "light" | "dark") => void }
      ).__tactSetTheme?.(id, mode)
    },
    { id: themeId, mode: scheme }
  )
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
  )
}

export const runContrastAxe = async (
  page: Page,
  options: { include?: string[]; exclude?: string[] } = {}
) => {
  await injectAxe(page)
  const { include, exclude = ['[role="img"] svg'] } = options
  return page.evaluate(
    async ({ includeSelectors, excludeSelectors }) => {
      const engine = (window as Window & { axe?: typeof axe }).axe!
      const context = includeSelectors?.length
        ? {
            include: includeSelectors.map((s) => [s]),
            exclude: excludeSelectors.map((s) => [s])
          }
        : excludeSelectors.length
          ? { include: [document.documentElement], exclude: excludeSelectors.map((s) => [s]) }
          : document
      const { violations, incomplete } = await engine.run(context, {
        runOnly: ["color-contrast"]
      })
      const realIncomplete = incomplete.flatMap(({ id, nodes }) =>
        nodes
          .filter(
            ({ html, failureSummary }) =>
              !html.includes('aria-hidden="true"') &&
              !(failureSummary ?? "").includes("Element content is too short")
          )
          .map(({ target, failureSummary, html }) => ({
            id,
            target: target.join(" "),
            html: html.slice(0, 140),
            summary: failureSummary?.split("\n")[1]?.trim() ?? failureSummary ?? ""
          }))
      )
      const realViolations = violations.flatMap(({ id, nodes }) =>
        nodes.map(({ target, failureSummary, html }) => ({
          id,
          target: target.join(" "),
          html: html.slice(0, 140),
          summary: failureSummary?.split("\n")[1]?.trim() ?? failureSummary ?? ""
        }))
      )
      return [...realViolations, ...realIncomplete]
    },
    { includeSelectors: include, excludeSelectors: exclude }
  )
}

export const runFullAxe = async (page: Page) => {
  await injectAxe(page)
  return page.evaluate(
    async ({ rules }) => {
      const engine = (window as Window & { axe?: typeof axe }).axe!
      const { violations } = await engine.run(document, { rules })
      return violations.flatMap(({ id, nodes }) =>
        nodes.map(({ target, failureSummary }) => ({
          id,
          target: target.join(" "),
          summary: failureSummary?.split("\n")[1]?.trim() ?? ""
        }))
      )
    },
    { rules: AXE_RULES }
  )
}

export const collectVisibleInteractiveNodeIds = async (
  page: Page,
  cdp: CDPSession
): Promise<number[]> => {
  await page.evaluate((selector) => {
    for (const el of document.querySelectorAll("[data-e2e-interactive]")) {
      el.removeAttribute("data-e2e-interactive")
    }
    for (const el of document.querySelectorAll<HTMLElement>(selector)) {
      if (el.closest("[aria-hidden='true'], [inert]")) continue
      const rect = el.getBoundingClientRect()
      if (rect.width < 2 || rect.height < 2) continue
      const style = getComputedStyle(el)
      if (style.visibility === "hidden" || style.display === "none" || style.opacity === "0") {
        continue
      }
      el.setAttribute("data-e2e-interactive", "1")
    }
  }, INTERACTIVE_SELECTOR)

  const { root } = await cdp.send("DOM.getDocument", { depth: 0 })
  const { nodeIds } = await cdp.send("DOM.querySelectorAll", {
    nodeId: root.nodeId,
    selector: "[data-e2e-interactive='1']"
  })
  return nodeIds
}

export const setPseudoStates = async (
  cdp: CDPSession,
  nodeIds: number[],
  forcedPseudoClasses: string[]
) => {
  await Promise.all(
    nodeIds.map((nodeId) =>
      cdp.send("CSS.forcePseudoState", { nodeId, forcedPseudoClasses }).catch(() => undefined)
    )
  )
}

const captureStyleSnapshot = async (page: Page) =>
  page.evaluate(() =>
    Array.from(document.querySelectorAll<HTMLElement>("[data-e2e-interactive='1']")).map((el) => {
      const s = getComputedStyle(el)
      const after = getComputedStyle(el, "::after")
      const parent = el.parentElement ? getComputedStyle(el.parentElement) : null
      const grandParent = el.parentElement?.parentElement
        ? getComputedStyle(el.parentElement.parentElement)
        : null
      const section = el.closest("[data-component]")?.getAttribute("data-component") ?? ""
      return {
        section,
        tag: el.tagName.toLowerCase(),
        role: el.getAttribute("role") ?? "",
        label:
          el.getAttribute("aria-label") ??
          el.textContent?.trim().slice(0, 40) ??
          el.getAttribute("placeholder") ??
          "",
        outlineStyle: s.outlineStyle,
        outlineWidth: parseFloat(s.outlineWidth) || 0,
        outlineColor: s.outlineColor,
        boxShadow: s.boxShadow,
        borderColor: s.borderColor,
        afterBoxShadow: after.boxShadow,
        afterOutlineWidth: parseFloat(after.outlineWidth) || 0,
        parentBoxShadow: parent?.boxShadow ?? "none",
        parentBorderColor: parent?.borderColor ?? "",
        grandParentBoxShadow: grandParent?.boxShadow ?? "none",
        grandParentBorderColor: grandParent?.borderColor ?? ""
      }
    })
  )

export const findMissingFocusIndicators = async (
  page: Page,
  cdp: CDPSession,
  nodeIds: number[]
) => {
  await setPseudoStates(cdp, nodeIds, [])
  const resting = await captureStyleSnapshot(page)
  await setPseudoStates(cdp, nodeIds, ["focus", "focus-visible"])
  const focused = await captureStyleSnapshot(page)
  await setPseudoStates(cdp, nodeIds, [])

  const missing: Array<{ section: string; tag: string; role: string; label: string }> = []
  const count = Math.min(resting.length, focused.length)
  for (let i = 0; i < count; i++) {
    const before = resting[i]!
    const after = focused[i]!
    const hasOutline =
      after.outlineStyle !== "none" &&
      after.outlineWidth > 0 &&
      after.outlineColor !== "rgba(0, 0, 0, 0)" &&
      after.outlineColor !== "transparent"
    const shadowChanged = after.boxShadow !== before.boxShadow && after.boxShadow !== "none"
    const borderChanged = after.borderColor !== before.borderColor
    const afterRing =
      (after.afterBoxShadow !== before.afterBoxShadow && after.afterBoxShadow !== "none") ||
      after.afterOutlineWidth > before.afterOutlineWidth
    const parentFocusWithin =
      (after.parentBoxShadow !== before.parentBoxShadow && after.parentBoxShadow !== "none") ||
      after.parentBorderColor !== before.parentBorderColor ||
      (after.grandParentBoxShadow !== before.grandParentBoxShadow &&
        after.grandParentBoxShadow !== "none") ||
      after.grandParentBorderColor !== before.grandParentBorderColor
    if (!hasOutline && !shadowChanged && !borderChanged && !afterRing && !parentFocusWithin) {
      missing.push({
        section: after.section,
        tag: after.tag,
        role: after.role,
        label: after.label
      })
    }
  }
  return missing
}
