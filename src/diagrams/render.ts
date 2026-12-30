export interface DiagramResult {
  svg: string
  width: number
  height: number
}

export function validate(source: string) {
  if (source.length > 50000) throw new Error("Maximum 50,000 characters")
  const input = source.replace(/^\s*%%(?!\{).*$/gm, "").trim()
  if (
    !/^(flowchart|graph|sequenceDiagram|stateDiagram(?:-v2)?|classDiagram(?:-v2)?|erDiagram|architecture-beta)\b/.test(
      input
    )
  )
    throw new Error(
      "Expected flowchart, sequenceDiagram, stateDiagram-v2, classDiagram, erDiagram or architecture-beta"
    )
  if (
    /%%\s*\{|^\s*---|(?:^|;)\s*(?:click|link|links|href|callback)\b|(?:javascript|https?|data|file):|@import|url\s*\(|<\s*\/?\s*(?:script|style|iframe|image|foreignobject)\b/im.test(
      source
    )
  )
    throw new Error("External actions, resources and configuration are disabled")
  return input
}

const local = /^#[\w:.-]+$/
const unsafe = /(?:url\s*\(\s*(?!#[\w:.-]+\))|@import|expression\s*\(|javascript:|\\|\/\*)/i
export async function sanitize(svg: string): Promise<DiagramResult> {
  const { default: purify } = await import("dompurify")
  const safe = purify.sanitize(svg, {
    USE_PROFILES: { svg: true },
    FORBID_TAGS: [
      "foreignObject",
      "image",
      "a",
      "animate",
      "animateTransform",
      "set",
      "script",
      "filter"
    ],
    ALLOW_DATA_ATTR: false,
    RETURN_DOM_FRAGMENT: true
  })
  const root = safe?.querySelector("svg")
  if (!root) throw new Error("Invalid SVG")
  // Keep Mermaid's themed fill, but mask the connector behind each label in every export.
  for (const rect of root.querySelectorAll<SVGRectElement>(".edgeLabel rect.background")) {
    rect.style.opacity = "1"
  }
  for (const node of [root, ...root.querySelectorAll("*")]) {
    if (node.localName === "style" && unsafe.test(node.textContent ?? "")) node.remove()
    for (const { name, value } of [...node.attributes]) {
      if (unsafe.test(value) || (/href$/i.test(name) && !local.test(value)))
        node.removeAttribute(name)
    }
  }
  const [, , width, height] = (root.getAttribute("viewBox") ?? "")
    .trim()
    .split(/[\s,]+/)
    .map(Number)
  if (!(width > 0 && height > 0 && Number.isFinite(width + height)))
    throw new Error("Invalid diagram size")
  root.setAttribute("width", String(width))
  root.setAttribute("height", String(height))
  root.removeAttribute("style")
  return { svg: new XMLSerializer().serializeToString(root), width, height }
}

let queue = Promise.resolve()
let sequence = 0
export function renderDiagram(source: string, palette: string[], signal: AbortSignal) {
  const run = async () => {
    signal.throwIfAborted()
    const input = validate(source)
    const { default: mermaid } = await import("mermaid")
    signal.throwIfAborted()
    const [background, textColor, primaryBorderColor, primaryColor] = palette
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: "strict",
      htmlLabels: false,
      flowchart: { htmlLabels: false },
      suppressErrorRendering: true,
      maxEdges: 300,
      maxTextSize: 50000,
      theme: "base",
      themeVariables: {
        background,
        textColor,
        primaryTextColor: textColor,
        lineColor: textColor,
        primaryColor,
        primaryBorderColor,
        secondaryColor: primaryColor,
        secondaryTextColor: textColor,
        tertiaryColor: background,
        tertiaryTextColor: textColor,
        mainBkg: primaryColor,
        nodeTextColor: textColor,
        actorBkg: primaryColor,
        actorTextColor: textColor,
        signalColor: textColor,
        signalTextColor: textColor,
        edgeLabelBackground: background,
        fontFamily: "system-ui, sans-serif"
      }
    })
    const stage = document.createElement("div")
    stage.style.cssText = "position:fixed;inset:0;visibility:hidden;pointer-events:none"
    stage.inert = true
    document.body.append(stage)
    try {
      const { svg } = await mermaid.render("tactDiagram" + ++sequence, input, stage)
      signal.throwIfAborted()
      return await sanitize(svg)
    } finally {
      stage.remove()
    }
  }
  const result = queue.then(run)
  queue = result.then(
    () => {},
    () => {}
  )
  return result
}

// Convert theme colors (including OKLCH) to sRGB for Mermaid's color parser.
export function colors(el: HTMLElement) {
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = 1
  const ctx = canvas.getContext("2d")!
  // Resolve light-dark() in the provider before drawing into a detached canvas.
  const probe = document.createElement("span")
  probe.hidden = true
  el.append(probe)
  try {
    return ["--ui-surface", "--ui-fg", "--ui-primary", "--ui-surface-100"].map((key) => {
      ctx.clearRect(0, 0, 1, 1)
      probe.style.color = "var(" + key + ")"
      ctx.fillStyle = getComputedStyle(probe).color
      ctx.fillRect(0, 0, 1, 1)
      return (
        "#" +
        Array.from(ctx.getImageData(0, 0, 1, 1).data.slice(0, 3), (n) =>
          n.toString(16).padStart(2, "0")
        ).join("")
      )
    })
  } finally {
    probe.remove()
  }
}

export async function exportDiagram(result: DiagramResult, format: "svg" | "png", scale = 2) {
  const blob = new Blob([result.svg], { type: "image/svg+xml;charset=utf-8" })
  if (format === "svg") return blob
  const url = URL.createObjectURL(blob)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const canvas = document.createElement("canvas")
    const ratio = Math.min(Math.max(0.1, scale), 4096 / Math.max(result.width, result.height))
    canvas.width = Math.max(1, Math.round(result.width * ratio))
    canvas.height = Math.max(1, Math.round(result.height * ratio))
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height)
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("PNG export failed"))))
    )
  } finally {
    URL.revokeObjectURL(url)
  }
}
