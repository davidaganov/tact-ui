import type { UiTheme } from "../types"
import { semanticColors } from "./design"
import { contrastRatio, hues, uiThemeTokens } from "./theme"

export type ThemeAuditCategory = "contrast" | "radius" | "spacing" | "typography" | "surface"
export type ThemeAuditSeverity = "error" | "warning"
export type ThemeAuditCode =
  | "contrast-solid"
  | "contrast-soft"
  | "contrast-surface"
  | "contrast-text"
  | "contrast-apca"
  | "contrast-semantic-collision"
  | "radius-scale-monotonic"
  | "radius-button-card"
  | "radius-input-card"
  | "radius-badge-proportion"
  | "radius-nested-collapse"
  | "radius-corner-intrusion"
  | "radius-concentric-mismatch"
  | "radius-dropdown-dialog"
  | "spacing-grid-alignment"
  | "spacing-outer-inner-ratio"
  | "spacing-control-alignment"
  | "spacing-control-inset"
  | "spacing-touch-target"
  | "type-scale"
  | "type-line-height"
  | "type-weight-hierarchy"
  | "type-tracking"
  | "surface-glass-legibility"
  | "surface-flat-borderless"

export interface ThemeAuditIssue {
  id: string
  code: ThemeAuditCode
  category: ThemeAuditCategory
  severity: ThemeAuditSeverity
  scheme?: "light" | "dark"
  role?: string
  title: string
  detail: string
  metric: string
  swatch?: { fg: string; bg: string }
}

export interface ThemeAuditReport {
  score: number
  errors: number
  warnings: number
  checksRun: number
  issues: ThemeAuditIssue[]
}

const PILL_THRESHOLD = 999

const apcaLuminance = (hex: string) => {
  const ch = (start: number) => (parseInt(hex.slice(start, start + 2), 16) / 255) ** 2.4
  const y = 0.2126729 * ch(1) + 0.7151522 * ch(3) + 0.072175 * ch(5)
  return y < 0.022 ? y + (0.022 - y) ** 1.414 : y
}

const apcaLc = (textHex: string, bgHex: string) => {
  const yTxt = apcaLuminance(textHex)
  const yBg = apcaLuminance(bgHex)
  if (Math.abs(yBg - yTxt) < 0.0005) return 0
  if (yBg > yTxt) {
    const sapc = (yBg ** 0.56 - yTxt ** 0.57) * 1.14
    return sapc < 0.1 ? 0 : (sapc - 0.027) * 100
  }
  const sapc = (yBg ** 0.65 - yTxt ** 0.62) * 1.14
  return sapc > -0.1 ? 0 : Math.abs((sapc + 0.027) * 100)
}

const rgbDistance = (hexA: string, hexB: string) => {
  const p = (h: string) => [
    parseInt(h.slice(1, 3), 16),
    parseInt(h.slice(3, 5), 16),
    parseInt(h.slice(5, 7), 16)
  ]
  const [r1, g1, b1] = p(hexA)
  const [r2, g2, b2] = p(hexB)
  const rMean = (r1 + r2) / 2
  const dr = r1 - r2
  const dg = g1 - g2
  const db = b1 - b2
  return Math.sqrt((2 + rMean / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rMean) / 256) * db * db)
}

const mixHex = (hexA: string, weightA: number, hexB: string) => {
  const parse = (h: string) => [
    parseInt(h.slice(1, 3), 16),
    parseInt(h.slice(3, 5), 16),
    parseInt(h.slice(5, 7), 16)
  ]
  const [r1, g1, b1] = parse(hexA)
  const [r2, g2, b2] = parse(hexB)
  const w = Math.max(0, Math.min(1, weightA))
  const toHex = (v: number) => Math.round(v).toString(16).padStart(2, "0")
  return `#${toHex(r1 * w + r2 * (1 - w))}${toHex(g1 * w + g2 * (1 - w))}${toHex(b1 * w + b2 * (1 - w))}`
}

/** Splits the arguments of a CSS function, but not those of the functions inside of it */
const splitArguments = (text: string) => {
  const parts = [""]
  let depth = 0
  for (const char of text) {
    if (char === "(") depth++
    if (char === ")") depth--
    if (char === "," && !depth) parts.push("")
    else parts[parts.length - 1] += char
  }
  return parts.map((part) => part.trim())
}

/** The HEX value of a color in one scheme, for everything that `uiThemeTokens` writes */
const resolveColor = (
  tokens: Record<string, string>,
  color: string | undefined,
  isDark: boolean,
  depth = 0
): string | undefined => {
  const value = color?.trim().toLowerCase()
  if (!value || depth > 9) return undefined
  if (/^#[0-9a-f]{6}$/.test(value)) return value
  if (/^#[0-9a-f]{3}$/.test(value)) return value.replace(/[0-9a-f]/g, "$&$&")
  if (value === "white") return "#ffffff"
  if (value === "black") return "#000000"

  const call = value.match(/^([a-z-]+)\((.*)\)$/s)
  if (!call) return undefined
  const args = splitArguments(call[2])
  const resolve = (part: string | undefined) => resolveColor(tokens, part, isDark, depth + 1)
  if (call[1] === "var") return resolve(tokens[args[0]] ?? args[1])
  if (call[1] === "light-dark") return resolve(args[isDark ? 1 : 0])
  if (call[1] !== "color-mix" || args[0] !== "in srgb") return undefined
  const share = args[1].match(/^(.+)\s+([\d.]+)%$/)
  const first = resolve(share?.[1])
  const second = resolve(args[2])
  return share && first && second ? mixHex(first, Number(share[2]) / 100, second) : undefined
}

const resolvePxToken = (
  tokens: Record<string, string>,
  key: string,
  fallbackPx: number,
  depth = 0
): number => {
  if (depth > 6) return fallbackPx
  const raw = tokens[key]?.trim()
  if (!raw) return fallbackPx
  if (raw.endsWith("%")) return parseFloat(raw) >= 50 ? 9999 : fallbackPx
  const varMatch = raw.match(/^var\((--[a-z0-9-]+)\)$/i)
  if (varMatch) return resolvePxToken(tokens, varMatch[1], fallbackPx, depth + 1)
  if (raw.endsWith("px")) return parseFloat(raw)
  if (raw.endsWith("rem")) return parseFloat(raw) * 16
  const num = parseFloat(raw)
  return Number.isFinite(num) ? num : fallbackPx
}

export const auditUiTheme = (
  theme: UiTheme,
  tokenOverrides?: Record<string, string>
): ThemeAuditReport => {
  const issues: ThemeAuditIssue[] = []
  let checksRun = 0

  const tokens: Record<string, string> = {
    ...uiThemeTokens(theme),
    ...tokenOverrides
  }

  const neutralHex = hues[theme.neutral]
  const roleNames = new Set([
    "primary",
    ...Object.keys(semanticColors),
    ...Object.keys(theme.colors)
  ])
  for (const scheme of ["light", "dark"] as const) {
    const isDark = scheme === "dark"
    const neutralBase = isDark ? "#08090d" : "#ffffff"
    const hexToken = (key: string) => resolveColor(tokens, tokens[key], isDark)
    const card = hexToken("--ui-surface") ?? neutralBase
    const background = hexToken("--ui-bg") ?? neutralBase
    let surface = card
    const style = theme.surface.style
    if (style === "tinted") surface = hexToken("--ui-primary-50") ?? card
    if (style === "layered") surface = mixHex(neutralHex, isDark ? 0.3 : 0.08, neutralBase)
    const isGlassPreset = theme.preset === "glass" || theme.preset === "neuroslop"
    if (style === "glass" || (style === "auto" && isGlassPreset)) {
      surface = mixHex(card, theme.surface.opacity, background)
    }
    const roleMap: Record<string, string> = {}

    // The main text and the weakest one that components use
    for (const token of ["--ui-fg", "--ui-fg-500"]) {
      const text = hexToken(token)
      if (!text) continue
      checksRun += 1
      const [ratio, behind] = [surface, background]
        .map((color): [number, string] => [contrastRatio(text, color), color])
        .sort(([a], [b]) => a - b)[0]!
      if (ratio >= 4.5) continue
      issues.push({
        id: `contrast-text-${scheme}-${token.slice(5)}`,
        code: "contrast-text",
        category: "contrast",
        severity: ratio < 3 ? "error" : "warning",
        scheme,
        title: `Text is hard to read in the ${scheme} scheme`,
        detail: `${token} falls below WCAG AA (4.5:1) on the surface or the background.`,
        metric: `${ratio.toFixed(2)}:1`,
        swatch: { fg: text, bg: behind }
      })
    }

    for (const role of roleNames) {
      const prefix =
        role === "primary" || Object.hasOwn(semanticColors, role)
          ? "--ui-" + role
          : "--ui-custom-" + role
      const hex = hexToken(prefix)
      const onColor = hexToken(prefix + "-solid-on")
      const softBg = hexToken(prefix + "-light")
      const softInk = hexToken(prefix + "-ink")
      if (!hex || !onColor || !softBg || !softInk) continue
      roleMap[role] = hex

      checksRun += 4

      const solidRatio = contrastRatio(hex, onColor)
      if (solidRatio < 4.5) {
        issues.push({
          id: `contrast-solid-${scheme}-${role}`,
          code: "contrast-solid",
          category: "contrast",
          severity: solidRatio < 3 ? "error" : "warning",
          scheme,
          role,
          title: `Solid ${role} text contrast`,
          detail: `Foreground text on solid ${role} falls below WCAG AA (4.5:1).`,
          metric: `${solidRatio.toFixed(2)}:1`,
          swatch: { fg: onColor, bg: hex }
        })
      }

      const lc = apcaLc(onColor, hex)
      if (lc < 58) {
        issues.push({
          id: `contrast-apca-${scheme}-${role}`,
          code: "contrast-apca",
          category: "contrast",
          severity: lc < 45 ? "error" : "warning",
          scheme,
          role,
          title: `Low APCA perceptual contrast on ${role}`,
          detail: `APCA lightness contrast (WCAG 3 draft) on solid ${role} is below Lc 58.`,
          metric: `Lc ${Math.round(lc)}`,
          swatch: { fg: onColor, bg: hex }
        })
      }

      const softRatio = contrastRatio(softInk, softBg)
      if (softRatio < 4.5) {
        issues.push({
          id: `contrast-soft-${scheme}-${role}`,
          code: "contrast-soft",
          category: "contrast",
          severity: softRatio < 3 ? "error" : "warning",
          scheme,
          role,
          title: `Soft ${role} contrast`,
          detail: `Soft badge/button text on ${role} tint is below 4.5:1.`,
          metric: `${softRatio.toFixed(2)}:1`,
          swatch: { fg: softInk, bg: softBg }
        })
      }

      const separationRatio = contrastRatio(hex, surface)
      if (separationRatio < 3) {
        issues.push({
          id: `contrast-surface-${scheme}-${role}`,
          code: "contrast-surface",
          category: "contrast",
          severity: separationRatio < 2 ? "error" : "warning",
          scheme,
          role,
          title: `${role} blends with ${scheme} surface`,
          detail: `Solid ${role} controls fall below WCAG 2.2 SC 1.4.11 non-text contrast (3:1) against card surfaces.`,
          metric: `${separationRatio.toFixed(2)}:1`,
          swatch: { fg: hex, bg: surface }
        })
      }
    }

    const semanticPairChecks: [string, string][] = [
      ["success", "warning"],
      ["warning", "danger"],
      ["success", "danger"],
      ["info", "success"]
    ]
    for (const [a, b] of semanticPairChecks) {
      checksRun += 1
      const hexA = roleMap[a]
      const hexB = roleMap[b]
      if (hexA && hexB) {
        const dist = rgbDistance(hexA, hexB)
        if (dist < 90) {
          issues.push({
            id: `contrast-semantic-collision-${scheme}-${a}-${b}`,
            code: "contrast-semantic-collision",
            category: "contrast",
            severity: "warning",
            scheme,
            role: a,
            title: `Semantic roles "${a}" and "${b}" are too similar`,
            detail: `Status colors should stay visually distinct for quick recognition and color-vision accessibility.`,
            metric: `Δ ${Math.round(dist)}`,
            swatch: { fg: hexA, bg: hexB }
          })
        }
      }
    }
  }

  const xsR = resolvePxToken(tokens, "--ui-radius-xs", 0)
  const smR = resolvePxToken(tokens, "--ui-radius-sm", 0)
  const mdR = resolvePxToken(tokens, "--ui-radius-md", 0)
  const lgR = resolvePxToken(tokens, "--ui-radius-lg", 0)
  const xlR = resolvePxToken(tokens, "--ui-radius-xl", 0)
  const xxlR = resolvePxToken(tokens, "--ui-radius-2xl", 0)

  const cardR = resolvePxToken(tokens, "--ui-card-radius", xlR)
  const dialogR = resolvePxToken(tokens, "--ui-dialog-radius", xlR)
  const dropdownR = resolvePxToken(tokens, "--ui-dropdown-radius", Math.min(14, lgR))
  const buttonR = resolvePxToken(
    tokens,
    "--ui-button-radius",
    resolvePxToken(tokens, "--ui-radius-control", mdR)
  )
  const inputR = resolvePxToken(
    tokens,
    "--ui-input-radius",
    resolvePxToken(tokens, "--ui-radius-field", mdR)
  )
  const badgeR = resolvePxToken(tokens, "--ui-badge-radius", 9999)

  checksRun += 8

  const scaleOrdered = xsR <= smR && smR <= mdR && mdR <= lgR && lgR <= xlR && xlR <= xxlR
  const tierDistinct = mdR === 0 || (xlR > mdR && mdR > xsR)
  if (!scaleOrdered || !tierDistinct) {
    issues.push({
      id: "radius-scale-monotonic",
      code: "radius-scale-monotonic",
      category: "radius",
      severity: "error",
      title: "Global radius scale lacks proportional hierarchy",
      detail:
        "Radius tokens must progress monotonically (xs < md < xl) so macro cards, medium controls, and micro badges stay visually distinct.",
      metric: `xs:${xsR} sm:${smR} md:${mdR} lg:${lgR} xl:${xlR}`
    })
  }

  if (buttonR < PILL_THRESHOLD && cardR < PILL_THRESHOLD && buttonR > cardR) {
    issues.push({
      id: "radius-button-card",
      code: "radius-button-card",
      category: "radius",
      severity: "warning",
      title: "Button radius exceeds card radius",
      detail: "Inner controls with larger corner radius than their container break nesting.",
      metric: `button ${buttonR}px > card ${cardR}px`
    })
  }

  if (inputR < PILL_THRESHOLD && cardR < PILL_THRESHOLD && inputR > cardR) {
    issues.push({
      id: "radius-input-card",
      code: "radius-input-card",
      category: "radius",
      severity: "warning",
      title: "Input radius exceeds card radius",
      detail: "Inputs inside cards should have a smaller or equal corner radius.",
      metric: `input ${inputR}px > card ${cardR}px`
    })
  }

  if (badgeR < PILL_THRESHOLD && cardR > 0 && cardR < PILL_THRESHOLD && badgeR >= cardR) {
    issues.push({
      id: "radius-badge-proportion",
      code: "radius-badge-proportion",
      category: "radius",
      severity: "warning",
      title: "Micro badge radius matches or exceeds card radius",
      detail:
        "Small non-pill badges should use a proportionally tighter radius than macro card containers.",
      metric: `badge ${badgeR}px >= card ${cardR}px`
    })
  }

  if (cardR >= 16 && cardR < PILL_THRESHOLD && (buttonR <= 4 || inputR <= 4)) {
    issues.push({
      id: "radius-concentric-mismatch",
      code: "radius-concentric-mismatch",
      category: "radius",
      severity: "warning",
      title: "Sharp controls inside heavily rounded cards",
      detail: "Large gap between outer card radius and inner control radius breaks concentricity.",
      metric: `card ${cardR}px / ctrl ${Math.min(buttonR, inputR)}px`
    })
  }

  const insetSm = resolvePxToken(tokens, "--ui-control-inset-sm", 4)
  const insetMd = resolvePxToken(tokens, "--ui-control-inset-md", 4)
  const insetLg = resolvePxToken(tokens, "--ui-control-inset-lg", 6)

  if (mdR >= 6 && mdR < PILL_THRESHOLD && (mdR - insetSm < 3 || mdR - insetMd < 3)) {
    issues.push({
      id: "radius-nested-collapse",
      code: "radius-nested-collapse",
      category: "radius",
      severity: "warning",
      title: "Nested control radius collapses inside rounded shell",
      detail:
        "Per Apple HIG / Material 3 concentricity (outer - inset), nested controls should retain >= 3px radius inside rounded shells.",
      metric: `outer ${mdR}px - inset ${Math.max(insetSm, insetMd)}px = ${mdR - Math.max(insetSm, insetMd)}px`
    })
  }

  if (dropdownR < PILL_THRESHOLD && dialogR < PILL_THRESHOLD && dropdownR > dialogR + 8) {
    issues.push({
      id: "radius-dropdown-dialog",
      code: "radius-dropdown-dialog",
      category: "radius",
      severity: "warning",
      title: "Dropdown radius exceeds dialog radius",
      detail: "Popovers look inconsistent when rounder than modal containers.",
      metric: `dropdown ${dropdownR}px / dialog ${dialogR}px`
    })
  }

  const cardPad = resolvePxToken(tokens, "--ui-card-padding", 16)

  if (cardR > 0 && cardR < PILL_THRESHOLD && cardPad < cardR * 0.45) {
    issues.push({
      id: "radius-corner-intrusion",
      code: "radius-corner-intrusion",
      category: "radius",
      severity: "warning",
      title: "Card corner radius intrudes into content safe area",
      detail:
        "Keep card padding >= 0.45 × card radius so corner curves do not crowd or clip inner text.",
      metric: `pad ${cardPad}px < ${(cardR * 0.45).toFixed(1)}px (r:${cardR}px)`
    })
  }

  const cardPadWide = resolvePxToken(tokens, "--ui-card-padding-wide", 24)
  const cellPad = resolvePxToken(tokens, "--ui-cell-padding", 12)
  const gap = resolvePxToken(tokens, "--ui-gap", 12)
  const ctrlXxs = resolvePxToken(tokens, "--ui-control-h-xxs", 20)
  const ctrlXs = resolvePxToken(tokens, "--ui-control-h-xs", 28)
  const btnSm = resolvePxToken(tokens, "--ui-button-height-sm", 32)
  const btnMd = resolvePxToken(tokens, "--ui-button-height-md", 40)
  const btnLg = resolvePxToken(tokens, "--ui-button-height-lg", 48)
  const inpSm = resolvePxToken(tokens, "--ui-input-height-sm", 32)
  const inpMd = resolvePxToken(tokens, "--ui-input-height-md", 40)
  const inpLg = resolvePxToken(tokens, "--ui-input-height-lg", 48)
  const pxSm = resolvePxToken(tokens, "--ui-control-px-sm", 12)
  const pxMd = resolvePxToken(tokens, "--ui-control-px-md", 14)
  const pxLg = resolvePxToken(tokens, "--ui-control-px-lg", 18)

  checksRun += 5

  const gridTokens: [string, number][] = [
    ["card-padding", cardPad],
    ["card-padding-wide", cardPadWide],
    ["cell-padding", cellPad],
    ["gap", gap],
    ["control-xxs", ctrlXxs],
    ["control-xs", ctrlXs],
    ["button-sm", btnSm],
    ["button-md", btnMd],
    ["button-lg", btnLg],
    ["input-sm", inpSm],
    ["input-md", inpMd],
    ["input-lg", inpLg]
  ]
  const offGrid = gridTokens.filter(([, v]) => v % 4 !== 0)
  if (offGrid.length > 0) {
    issues.push({
      id: "spacing-grid-alignment",
      code: "spacing-grid-alignment",
      category: "spacing",
      severity: "warning",
      title: "Spacing tokens drift off the 4px rhythm grid",
      detail: "Core paddings, gaps, and control heights should be multiples of 4px.",
      metric: offGrid.map(([k, v]) => `${k}:${v}px`).join(", ")
    })
  }

  if (cardPad < gap || cardPadWide <= cardPad || cardPad < cellPad) {
    issues.push({
      id: "spacing-outer-inner-ratio",
      code: "spacing-outer-inner-ratio",
      category: "spacing",
      severity: "error",
      title: "Outer container padding tighter than inner spacing",
      detail:
        "Card padding must be >= internal gap and cell padding, and wide padding must exceed standard padding.",
      metric: `pad ${cardPad}px / wide ${cardPadWide}px / gap ${gap}px`
    })
  }

  const heightsOrdered =
    ctrlXxs < ctrlXs &&
    ctrlXs < btnSm &&
    btnSm < btnMd &&
    btnMd < btnLg &&
    inpSm < inpMd &&
    inpMd < inpLg
  const controlsAligned = btnSm === inpSm && btnMd === inpMd && btnLg === inpLg
  if (!heightsOrdered || !controlsAligned) {
    issues.push({
      id: "spacing-control-alignment",
      code: "spacing-control-alignment",
      category: "spacing",
      severity: "warning",
      title: "Button and input heights are misaligned",
      detail:
        "Control sizes must scale strictly (xxs < xs < sm < md < lg) and match across components for toolbar alignment.",
      metric: `sm ${btnSm}/${inpSm} · md ${btnMd}/${inpMd} · lg ${btnLg}/${inpLg}`
    })
  }

  if (ctrlXs < 24 || btnMd < 32 || inpMd < 32) {
    issues.push({
      id: "spacing-touch-target",
      code: "spacing-touch-target",
      category: "spacing",
      severity: "error",
      title: "Control height below WCAG 2.2 target size minimum",
      detail:
        "Interactive xs targets must be >= 24px (WCAG 2.2 SC 2.5.8) and default md controls >= 32px.",
      metric: `xs:${ctrlXs}px · md:${Math.min(btnMd, inpMd)}px`
    })
  }

  const insetPairs: [string, number, number, number][] = [
    ["sm", btnSm, insetSm, pxSm],
    ["md", btnMd, insetMd, pxMd],
    ["lg", btnLg, insetLg, pxLg]
  ]
  const badInset = insetPairs.filter(
    ([, h, inset, padX]) => inset % 2 !== 0 || inset > padX || h - 2 * inset < 16
  )
  if (badInset.length > 0) {
    issues.push({
      id: "spacing-control-inset",
      code: "spacing-control-inset",
      category: "spacing",
      severity: "warning",
      title: "Control inset breaks nested element proportion",
      detail:
        "Embedded elements need inset <= text padding, on a 2px step, leaving at least 16px inner height.",
      metric: badInset.map(([k, h, inset]) => `${k}:${inset}px/${h - 2 * inset}px`).join(", ")
    })
  }

  checksRun += 4
  const effectiveBodyPx = 14 * theme.typography.scale
  if (effectiveBodyPx < 12 || effectiveBodyPx > 19) {
    issues.push({
      id: "type-scale",
      code: "type-scale",
      category: "typography",
      severity: effectiveBodyPx < 11 ? "error" : "warning",
      title: "Body font size out of comfort range",
      detail: "Recommended base body size for UI controls is 12px–18px.",
      metric: `${effectiveBodyPx.toFixed(1)}px`
    })
  }

  if (theme.typography.lineHeight < 1.35 || theme.typography.lineHeight > 1.85) {
    issues.push({
      id: "type-line-height",
      code: "type-line-height",
      category: "typography",
      severity: "warning",
      title: "Line height outside optimal range",
      detail: "Line heights below 1.35 feel cramped; above 1.85 break multi-line alignment.",
      metric: `${theme.typography.lineHeight.toFixed(2)}`
    })
  }

  if (theme.typography.headingWeight - theme.typography.bodyWeight < 100) {
    issues.push({
      id: "type-weight-hierarchy",
      code: "type-weight-hierarchy",
      category: "typography",
      severity: "warning",
      title: "Weak heading/body weight contrast",
      detail: "Keep at least 100 weight steps between headings and body text.",
      metric: `${theme.typography.headingWeight} / ${theme.typography.bodyWeight}`
    })
  }

  if (theme.typography.tracking < -0.05 || theme.typography.tracking > 0.08) {
    issues.push({
      id: "type-tracking",
      code: "type-tracking",
      category: "typography",
      severity: "warning",
      title: "Extreme letter spacing",
      detail: "Tight or overly wide tracking hurts legibility in small labels and tables.",
      metric: `${theme.typography.tracking}em`
    })
  }

  checksRun += 2
  if (theme.surface.style === "glass" && theme.surface.opacity < 0.45 && theme.surface.blur < 8) {
    issues.push({
      id: "surface-glass-legibility",
      code: "surface-glass-legibility",
      category: "surface",
      severity: "warning",
      title: "Low glass opacity with weak blur",
      detail:
        "Increase opacity (>= 0.45) or blur (>= 8px) so text stays readable over backgrounds.",
      metric: `${Math.round(theme.surface.opacity * 100)}% / ${theme.surface.blur}px`
    })
  }

  if (
    theme.elevation === "flat" &&
    theme.surface.borderWidth === 0 &&
    theme.surface.style !== "tinted" &&
    theme.surface.style !== "contrast"
  ) {
    issues.push({
      id: "surface-flat-borderless",
      code: "surface-flat-borderless",
      category: "surface",
      severity: "warning",
      title: "Flat cards with zero border width",
      detail: "Without shadow or border, card boundaries blend into the page background.",
      metric: "flat · 0px border"
    })
  }

  const errors = issues.filter((i) => i.severity === "error").length
  const warnings = issues.filter((i) => i.severity === "warning").length
  const penalty = errors * 14 + warnings * 5
  const score = Math.max(0, 100 - penalty)

  return {
    score,
    errors,
    warnings,
    checksRun,
    issues
  }
}
