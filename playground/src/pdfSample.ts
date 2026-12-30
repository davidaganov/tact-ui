const escapePdfText = (text: string) =>
  text.replaceAll("\\", "\\\\").replaceAll("(", "\\(").replaceAll(")", "\\)")

const rgb = (r: number, g: number, b: number) =>
  `${(r / 255).toFixed(3)} ${(g / 255).toFixed(3)} ${(b / 255).toFixed(3)}`

interface MetricItem {
  label: string
  value: string
  note: string
}

interface TableRow {
  col1: string
  col2: string
  col3: string
}

interface SamplePageSpec {
  badge: string
  title: string
  subtitle: string
  metrics: MetricItem[]
  sectionTitle: string
  paragraphs: string[]
  tableTitle: string
  tableHead: TableRow
  tableRows: TableRow[]
  calloutTitle: string
  calloutBody: string
}

const buildPageStream = (spec: SamplePageSpec, pageIndex: number, totalPages: number): string => {
  const cmds: string[] = []
  const fill = (r: number, g: number, b: number) => cmds.push(`${rgb(r, g, b)} rg`)
  const stroke = (r: number, g: number, b: number) => cmds.push(`${rgb(r, g, b)} RG`)
  const rectFill = (x: number, y: number, w: number, h: number) =>
    cmds.push(`${x} ${y} ${w} ${h} re f`)
  const rectStroke = (x: number, y: number, w: number, h: number, lw = 0.75) =>
    cmds.push(`${lw} w ${x} ${y} ${w} ${h} re S`)
  const line = (x1: number, y1: number, x2: number, y2: number, lw = 0.75) =>
    cmds.push(`${lw} w ${x1} ${y1} m ${x2} ${y2} l S`)
  const text = (font: "F1" | "F2", size: number, x: number, y: number, value: string) => {
    cmds.push("BT", `/${font} ${size} Tf`, `${x} ${y} Td`, `(${escapePdfText(value)}) Tj`, "ET")
  }

  // Top dark slate header banner
  fill(15, 23, 42)
  rectFill(0, 686, 612, 106)

  // Accent stripe along top edge
  fill(37, 99, 235)
  rectFill(0, 786, 612, 6)

  // Badge pill
  fill(30, 58, 138)
  rectFill(48, 752, 132, 18)
  fill(191, 219, 254)
  text("F2", 8.5, 56, 758, spec.badge)

  // Header title & subtitle
  fill(255, 255, 255)
  text("F2", 22, 48, 722, spec.title)
  fill(148, 163, 184)
  text("F1", 10.5, 48, 702, spec.subtitle)

  // 3 KPI metric cards
  const cardW = 162
  const cardGap = 15
  spec.metrics.forEach((metric, idx) => {
    const cx = 48 + idx * (cardW + cardGap)
    const cy = 594
    fill(248, 250, 252)
    rectFill(cx, cy, cardW, 72)
    stroke(226, 232, 240)
    rectStroke(cx, cy, cardW, 72, 0.8)
    fill(37, 99, 235)
    rectFill(cx, cy + 69, cardW, 3)

    fill(100, 116, 139)
    text("F2", 8.5, cx + 12, cy + 50, metric.label)
    fill(15, 23, 42)
    text("F2", 18, cx + 12, cy + 27, metric.value)
    fill(71, 85, 105)
    text("F1", 8.5, cx + 12, cy + 11, metric.note)
  })

  // Main prose section
  fill(15, 23, 42)
  text("F2", 13.5, 48, 558, spec.sectionTitle)
  stroke(226, 232, 240)
  line(48, 550, 564, 550, 0.8)

  let cursorY = 530
  fill(51, 65, 85)
  for (const paragraph of spec.paragraphs) {
    text("F1", 10.5, 48, cursorY, paragraph)
    cursorY -= 17
  }

  // Structured summary table
  const tableTop = cursorY - 18
  fill(15, 23, 42)
  text("F2", 12, 48, tableTop, spec.tableTitle)

  const headerY = tableTop - 26
  fill(241, 245, 249)
  rectFill(48, headerY, 516, 22)
  stroke(203, 213, 225)
  rectStroke(48, headerY, 516, 22, 0.75)

  fill(30, 41, 59)
  text("F2", 9, 58, headerY + 7, spec.tableHead.col1)
  text("F2", 9, 230, headerY + 7, spec.tableHead.col2)
  text("F2", 9, 430, headerY + 7, spec.tableHead.col3)

  spec.tableRows.forEach((row, rIdx) => {
    const ry = headerY - (rIdx + 1) * 24
    if (rIdx % 2 === 1) {
      fill(248, 250, 252)
      rectFill(48, ry, 516, 24)
    }
    stroke(226, 232, 240)
    line(48, ry, 564, ry, 0.6)
    fill(15, 23, 42)
    text("F2", 9.5, 58, ry + 8, row.col1)
    fill(51, 65, 85)
    text("F1", 9.5, 230, ry + 8, row.col2)
    fill(37, 99, 235)
    text("F2", 9.5, 430, ry + 8, row.col3)
  })

  // Bottom callout box
  const calloutY = 128
  fill(239, 246, 255)
  rectFill(48, calloutY, 516, 62)
  fill(37, 99, 235)
  rectFill(48, calloutY, 4, 62)
  stroke(191, 219, 254)
  rectStroke(48, calloutY, 516, 62, 0.75)

  fill(30, 64, 175)
  text("F2", 10, 64, calloutY + 41, spec.calloutTitle)
  fill(30, 58, 138)
  text("F1", 9.5, 64, calloutY + 23, spec.calloutBody)

  // Footer with divider and page number
  stroke(226, 232, 240)
  line(48, 66, 564, 66, 0.75)
  fill(100, 116, 139)
  text("F1", 8.5, 48, 48, "TactUI Design System  |  Optional Addon Architecture")
  text("F2", 8.5, 512, 48, `Page ${pageIndex + 1} / ${totalPages}`)

  return cmds.join("\n")
}

export const createSamplePdfBytes = (pages: SamplePageSpec[]): Uint8Array => {
  const objects: string[] = []
  const addObj = (body: string) => {
    objects.push(body)
    return objects.length
  }

  const fontRegularId = addObj("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>")
  const fontBoldId = addObj("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>")
  const pagesId = addObj("")
  const pageIds: number[] = []

  pages.forEach((spec, idx) => {
    const stream = buildPageStream(spec, idx, pages.length)
    const contentId = addObj(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`)
    const pageId = addObj(
      `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 ${fontRegularId} 0 R /F2 ${fontBoldId} 0 R >> >> /Contents ${contentId} 0 R >>`
    )
    pageIds.push(pageId)
  })

  objects[pagesId - 1] =
    `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageIds.length} >>`
  const catalogId = addObj(`<< /Type /Catalog /Pages ${pagesId} 0 R >>`)

  let output = "%PDF-1.4\n"
  const offsets: number[] = [0]
  for (let i = 0; i < objects.length; i++) {
    offsets.push(output.length)
    output += `${i + 1} 0 obj\n${objects[i]}\nendobj\n`
  }

  const xrefOffset = output.length
  output += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`
  for (let i = 1; i < offsets.length; i++) {
    output += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`
  }
  output += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`

  return new TextEncoder().encode(output)
}

export const defaultSamplePdf = () =>
  createSamplePdfBytes([
    {
      badge: "TACT-UI / PDF ADDON",
      title: "TactUI PDF Viewer",
      subtitle: "Architecture Overview & Interactive Document Preview",
      metrics: [
        { label: "CORE OVERHEAD", value: "0 bytes", note: "Strict addon isolation" },
        { label: "PEER ENGINE", value: "PDF.js 6.5", note: "Apache-2.0 optional peer" },
        { label: "SSR OUTPUT", value: "Fixed Shell", note: "Zero worker on server" }
      ],
      sectionTitle: "1. Design Contract & Interactive Capabilities",
      paragraphs: [
        "This 3-page sample document is generated locally with zero external network requests.",
        "Use the toolbar to navigate pages, switch between Fit Width and Fit Page, rotate by 90",
        "degrees, open the thumbnails sidebar, or search keywords across all pages.",
        "Selectable text stays aligned with the rendered canvas across zoom and rotation changes."
      ],
      tableTitle: "Supported Viewer Features",
      tableHead: { col1: "Capability", col2: "Behavior", col3: "Status" },
      tableRows: [
        { col1: "Text Layer", col2: "Native text selection & match highlights", col3: "Enabled" },
        { col1: "Zoom Modes", col2: "Fit width, Fit page, 25% to 400% scale", col3: "Enabled" },
        { col1: "Thumbnails", col2: "Lazy IntersectionObserver + mobile drawer", col3: "Enabled" },
        {
          col1: "Password PDF",
          col2: "Prompt callback with retry on wrong password",
          col3: "Enabled"
        }
      ],
      calloutTitle: "Try Searching This Document",
      calloutBody:
        "Open Search in the toolbar and type 'worker' or 'GPU memory' to jump directly to matching pages."
    },
    {
      badge: "BUNDLE ISOLATION",
      title: "Worker & Asset Isolation",
      subtitle: "Zero Leaked Bytes in Core-Only Applications",
      metrics: [
        { label: "WORKER LOADING", value: "Explicit URL", note: "Passed by host app" },
        { label: "OPTIONAL ASSETS", value: "On Demand", note: "CMaps, fonts, WASM" },
        { label: "DYNAMIC IMPORT", value: "Client Only", note: "Loaded in onMounted" }
      ],
      sectionTitle: "2. How Host Applications Supply the Worker",
      paragraphs: [
        "pdfjs-dist is declared as an optional peer dependency so core-only bundles never pull",
        "in PDF rendering code or worker assets. The host application passes workerUrl explicitly",
        "using Vite ?url imports or a static path resolved against Nuxt baseURL.",
        "Optional CMaps, standard fonts, and WASM decoders are forwarded only when configured."
      ],
      tableTitle: "Integration Targets",
      tableHead: { col1: "Framework", col2: "Recommended Worker Strategy", col3: "SSR Safe" },
      tableRows: [
        { col1: "Vue 3 + Vite", col2: "import worker from pdf.worker.min.mjs?url", col3: "Yes" },
        { col1: "Nuxt 4", col2: "Serve from public/ + runtimeConfig.baseURL", col3: "Yes" },
        { col1: "Custom CDN", col2: "Pinned same-version URL matching pdfjs-dist", col3: "Yes" }
      ],
      calloutTitle: "Clean Lifecycle Management",
      calloutBody:
        "Changing src or unmounting cancels in-flight render tasks and destroys the active PDF loading task."
    },
    {
      badge: "SAFETY & LIMITS",
      title: "Security & Memory Bounds",
      subtitle: "Production Guards for Large and Untrusted Documents",
      metrics: [
        { label: "EMBEDDED JS", value: "Disabled", note: "isEvalSupported: false" },
        { label: "CANVAS LIMIT", value: "4.19 MP", note: "Configurable maxCanvasPixels" },
        { label: "PAGE CACHE", value: "12 pages", note: "Bounded LRU eviction" }
      ],
      sectionTitle: "3. Protecting Mobile & Desktop Sessions",
      paragraphs: [
        "Embedded JavaScript actions inside PDF files are disabled by default to reduce attack",
        "surface. Canvas output resolution is bounded by maxCanvasPixels so high-DPR mobile",
        "devices never allocate excessive GPU memory when zooming deeply into dense drawings.",
        "Text search works on embedded text layers; scanned PDFs render cleanly as page images."
      ],
      tableTitle: "Default Safety Configuration",
      tableHead: { col1: "Prop", col2: "Default Value", col3: "Purpose" },
      tableRows: [
        { col1: "maxCanvasPixels", col2: "4,194,304 px (2048 x 2048)", col3: "Cap GPU memory" },
        { col1: "maxCachedPages", col2: "12 pages", col3: "Bound RAM cache" },
        { col1: "allowPrint", col2: "false", col3: "Opt-in printing" },
        { col1: "allowDownload", col2: "true", col3: "Original file save" }
      ],
      calloutTitle: "Accessibility Verified",
      calloutBody:
        "Keyboard-focusable scroll viewport, accessible toolbar buttons, and mobile TactDrawer thumbnails."
    }
  ])
