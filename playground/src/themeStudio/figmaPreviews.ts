import catalog from "virtual:pure-catalog"
import { recipes } from "../../../figma/recipes"
import type { Kit, PreviewLayer } from "../../../figma/schema"
import type { UiTheme } from "../../../src/types/theme.interface"
import { initialValues, slotText } from "../samples"

function auxiliaryPreview(name: string): NonNullable<Kit["previews"]>[string] | undefined {
  const surface = (width: number, height: number): PreviewLayer => ({
    name: "Surface",
    x: 0,
    y: 0,
    width,
    height,
    radius: 8,
    fill: "surface",
    stroke: "border-200"
  })
  const text = (value: string, x: number, y: number, width: number, fill = "fg"): PreviewLayer => ({
    name: "Text",
    x,
    y,
    width,
    height: 20,
    radius: 0,
    text: value,
    fill,
    fontSize: 14
  })
  if (name === "Logo")
    return { width: 90, height: 24, layers: [text("Brand", 0, 2, 90, "primary-ink")] }
  if (name === "Provider")
    return {
      width: 110,
      height: 40,
      layers: [
        { name: "Button", x: 0, y: 0, width: 110, height: 40, radius: 8, fill: "primary" },
        text("Continue", 18, 10, 80, "primary-on")
      ]
    }
  if (name === "MobileTabBar")
    return {
      width: 360,
      height: 64,
      layers: [
        surface(360, 64),
        ...["Home", "Projects", "Settings"].flatMap((v, i) => [
          {
            name: "Icon",
            x: 48 + i * 120,
            y: 8,
            width: 24,
            height: 24,
            radius: 6,
            fill: i === 0 ? "primary-light" : "surface-100"
          },
          text(v, 36 + i * 120, 36, 80, i === 0 ? "primary-ink" : "fg-500")
        ])
      ]
    }
  if (name === "ImageUndoOverlay")
    return {
      width: 320,
      height: 64,
      layers: [
        surface(320, 64),
        text("Image removed", 16, 22, 150),
        { name: "Undo button", x: 234, y: 12, width: 72, height: 40, radius: 8, fill: "primary" },
        text("Undo", 249, 22, 50, "primary-on")
      ]
    }
}

/** Capture the same rendered examples used by the explorer as editable layers. */
export async function capturePreviews(kit: Kit, theme: UiTheme, progress: (n: number) => void) {
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = 1
  const ctx = canvas.getContext("2d")!
  const palette = Object.entries(kit.colors).map(([name, [c]]) => ({ name, c }))
  function color(css: string): string | undefined {
    if (!css || css === "transparent") return
    ctx.clearRect(0, 0, 1, 1)
    ctx.fillStyle = css
    ctx.fillRect(0, 0, 1, 1)
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data
    if (a < 20) return
    let best = "",
      distance = Infinity
    for (const { name, c } of palette) {
      const d =
        (r / 255 - c.r) ** 2 + (g / 255 - c.g) ** 2 + (b / 255 - c.b) ** 2 + (a / 255 - c.a) ** 2
      if (d < distance) {
        distance = d
        best = name
      }
    }
    return best
  }
  const previews: NonNullable<Kit["previews"]> = {}
  const entries = catalog.filter(({ name }) => {
    const key = name.replace(/^Tact/, "")
    return (
      !recipes[key] &&
      (!kit.plan ||
        (kit.plan.groups[key] &&
          ![
            "AvatarDialog",
            "ConfirmDialog",
            "UnsavedChangesDialog",
            "PromptDialog",
            "Modal",
            "ActionSheet",
            "OptionPickerDialog",
            "Drawer",
            "DrawerHeader",
            "DrawerBody",
            "DrawerActions",
            "Avatar",
            "Dialog",
            "RadioGroup",
            "CheckboxGroup",
            "TagGroup",
            "PinInput",
            "Calendar",
            "DateRangeCalendar",
            "DatePicker",
            "TimePicker",
            "TableCell",
            "TableHead",
            "TableRow",
            "TableHeader",
            "TableBody",
            "Table",
            "DataTable",
            "DataGrid",
            "KanbanBoard",
            "Scheduler",
            "Tree",
            "Carousel",
            "NavigationMenu",
            "ScrollBlock",
            "MotionCard",
            "Icon",
            "Logo",
            "Map",
            "Provider",
            "ThemeConfigurator",
            "VisuallyHidden",
            "MotionDrawerStack",
            "MotionReorder",
            "MotionTabs",
            "Reveal",
            "StaggerList",
            "Transition",
            "MotionExpandCard",
            "MotionPresence",
            "MotionScrollReveal",
            "MotionTextReveal",
            "MotionCounter",
            "MotionMarquee",
            "MotionScrollProgress",
            "DataTableSkeleton",
            "MetricCard",
            "HeroSection",
            "PricingCard",
            "ResourceCard",
            "SidebarNavItem",
            "SidebarNavGroup",
            "Sidebar",
            "TopNav",
            "MobileTabBar",
            "AspectRatio",
            "Container",
            "Splitter",
            "AppShell",
            "Accordion",
            "Tabs",
            "Listbox",
            "Toolbar",
            "ListGroup",
            "FilterMenu",
            "FilterMenuField",
            "SortingMenu",
            "DataToolbar",
            "UploadDropzone",
            "AttachmentPreview",
            "ImageUndoOverlay",
            "ImageItem",
            "ImagesPanel",
            "ImageManagerDialog",
            "ImagePreviewDialog",
            "ChatMessage",
            "ChatComposer",
            "ChatThinkingIndicator",
            "FormField",
            "FormSection",
            "Form",
            "AuthForm",
            "Stepper",
            "FormWizard",
            "AutoForm",
            "TagsInput",
            "FieldArray",
            "SchemaForm",
            "EntityAvatar",
            "CodeBlock",
            "CodeDiff",
            "CodePreview",
            "Prose",
            "RichEditor",
            "ActivityFeed",
            "StatusPage",
            "TerminalBlock",
            "Collapse",
            "StatWidget",
            "StatGroup",
            "ChartCanvas",
            "BarChart",
            "LineChart",
            "AreaChart",
            "DonutChart",
            "Sparkline",
            "RadarChart",
            "HeatmapChart",
            "GaugeChart",
            "FunnelChart",
            "CommandPalette",
            "CommandPaletteTrigger",
            "DateRangePicker",
            "MonthPicker",
            "MonthRangePicker",
            "YearPicker",
            "YearRangePicker",
            "Rating",
            "Range",
            "SliderArea",
            "ColorArea",
            "ColorSlider",
            "ColorSwatchPicker",
            "ColorPicker",
            "PageHeader",
            "SectionHeader",
            "DetailHeader",
            "DetailSection",
            "EmptyState",
            "Pagination",
            "Breadcrumb",
            "TableOfContents",
            "TabStrip",
            "PillGroup",
            "PillSwitcher",
            "LoadingScreen",
            "ToastContainer",
            "ToastItem",
            "Menubar",
            "Dropdown",
            "ContextMenu",
            "SearchSelect",
            "Autocomplete",
            "MultiSelectPopover",
            "Popover",
            "HoverCard",
            "Tooltip",
            "DateRangeField",
            "TimeRangeField"
          ].includes(key)))
    )
  })
  if (!entries.length) return previews
  let done = 0
  async function worker() {
    const frame = document.createElement("iframe")
    frame.style.cssText =
      "position:fixed;left:0;top:0;opacity:0;width:800px;height:600px;pointer-events:none"
    frame.inert = true
    document.body.append(frame)
    try {
      await new Promise<void>((resolve, reject) => {
        const timer = setTimeout(() => reject(Error("Preview load timeout")), 15000)
        const ready = (e: MessageEvent) => {
          if (e.source === frame.contentWindow && e.data === "pure-ready") {
            clearTimeout(timer)
            window.removeEventListener("message", ready)
            resolve()
          }
        }
        window.addEventListener("message", ready)
        frame.src = "?sample"
      })
      while (entries.length) {
        const entry = entries.shift()
        if (!entry) break
        frame.contentWindow!.postMessage(
          JSON.parse(
            JSON.stringify({
              type: "pure-preview",
              name: entry.name,
              values:
                entry.name === "TactChartCanvas"
                  ? {
                      option: {
                        xAxis: { type: "category", data: ["A", "B", "C"] },
                        yAxis: {},
                        series: [{ type: "bar", data: [5, 9, 6] }],
                        animation: false
                      }
                    }
                  : ["TactMobileTabBar", "TactStatGroup"].includes(entry.name)
                    ? {}
                    : Object.fromEntries(
                        Object.entries(initialValues(entry)).filter(
                          ([key]) =>
                            key !== "schema" &&
                            !(entry.name === "TactFormWizard" && key === "steps")
                        )
                      ),
              text: slotText[entry.name] ?? "",
              theme,
              dark: false,
              thumbnail: true,
              lang: "en"
            })
          ),
          location.origin
        )
        const doc = frame.contentDocument!
        for (let attempt = 0; attempt < 100; attempt++) {
          await new Promise((r) => setTimeout(r, 40))
          if (doc.querySelector("[data-figma-preview='" + entry.name + "']")) break
        }
        await doc.fonts.ready
        await new Promise((r) => setTimeout(r, 180))
        for (const animation of doc.getAnimations()) {
          if (animation.effect?.getTiming().iterations !== Infinity) {
            try {
              animation.finish()
            } catch {
              /* inactive timeline */
            }
          }
        }
        const root =
          (entry.name === "TactToastContainer"
            ? doc.querySelector<HTMLElement>("[data-toast-id]")
            : null) ??
          doc.querySelector<HTMLElement>("[role=dialog]") ??
          doc.querySelector<HTMLElement>("[data-figma-preview='" + entry.name + "']")
        if (root) {
          const bounds = root.getBoundingClientRect()
          const layers: PreviewLayer[] = []
          function visit(el: Element, depth: number, parent?: number) {
            if (depth > 20 || layers.length >= 360) return
            const rect = el.getBoundingClientRect(),
              style = doc.defaultView!.getComputedStyle(el)
            if (
              rect.width < 1 ||
              rect.height < 1 ||
              (rect.width <= 1 && rect.height <= 1 && style.overflow === "hidden") ||
              style.visibility === "hidden" ||
              style.display === "none"
            )
              return
            const clip =
              ["hidden", "auto", "scroll", "clip"].includes(style.overflowY) ||
              ["hidden", "auto", "scroll", "clip"].includes(style.overflowX)
            if (parent !== undefined) {
              let ancestor: number | undefined = parent
              while (ancestor !== undefined) {
                const box: PreviewLayer = layers[ancestor]
                if (
                  box.clip &&
                  (rect.left >= bounds.left + box.x + box.width ||
                    rect.right <= bounds.left + box.x ||
                    rect.top >= bounds.top + box.y + box.height ||
                    rect.bottom <= bounds.top + box.y)
                )
                  return
                ancestor = box.parent
              }
            }
            const fill = color(style.backgroundColor),
              stroke =
                parseFloat(style.borderTopWidth) > 0 ? color(style.borderTopColor) : undefined
            const base = {
              parent,
              name: el.tagName.toLowerCase(),
              x: rect.x - bounds.x,
              y: rect.y - bounds.y,
              width: rect.width,
              height: rect.height,
              radius: parseFloat(style.borderTopLeftRadius) || 0
            }
            if (el.tagName.toLowerCase() === "svg") {
              const clone = el.cloneNode(true) as SVGElement
              const originals = [el, ...el.querySelectorAll("*")]
              const copies = [clone, ...clone.querySelectorAll("*")]
              originals.forEach((original, i) => {
                const css = doc.defaultView!.getComputedStyle(original)
                for (const prop of ["fill", "stroke", "stroke-width", "opacity"])
                  copies[i].setAttribute(prop, css.getPropertyValue(prop))
              })
              clone.setAttribute("xmlns", "http://www.w3.org/2000/svg")
              clone.setAttribute("width", String(rect.width))
              clone.setAttribute("height", String(rect.height))
              layers.push({
                ...base,
                stroke: el.classList.contains("lucide")
                  ? (color(style.color) ?? "fg-500")
                  : undefined,
                svg: clone.outerHTML
              })
              return
            }
            let container = parent
            const horizontal = style.flexDirection === "row"
            const flex = style.display === "flex" || style.display === "inline-flex"
            const children = Array.from(el.children).filter(
              (c) => c.getBoundingClientRect().width > 0
            )
            const safe =
              flex &&
              style.flexWrap === "nowrap" &&
              children.length > 0 &&
              children.every((c) => {
                const s = doc.defaultView!.getComputedStyle(c)
                return s.position !== "absolute" && s.position !== "fixed"
              }) &&
              ["normal", "start", "flex-start", "center", "end", "flex-end"].includes(
                style.justifyContent
              )
            if (fill || stroke || safe || children.length) {
              container = layers.length
              layers.push({
                ...base,
                clip: clip || undefined,
                fill,
                stroke,
                layout: safe
                  ? {
                      direction: horizontal ? "HORIZONTAL" : "VERTICAL",
                      gap: parseFloat(style.gap) || 0,
                      padding: [
                        style.paddingTop,
                        style.paddingRight,
                        style.paddingBottom,
                        style.paddingLeft
                      ].map((v) => parseFloat(v) || 0) as [number, number, number, number],
                      align:
                        style.alignItems === "center"
                          ? "CENTER"
                          : style.alignItems === "flex-end"
                            ? "MAX"
                            : "MIN"
                    }
                  : undefined
              })
            }
            for (const child of el.childNodes) {
              if (child.nodeType === 3 && child.textContent?.trim()) {
                const range = doc.createRange()
                range.selectNodeContents(child)
                const t = range.getBoundingClientRect(),
                  ink = color(style.color)
                if (t.width && t.height && ink)
                  layers.push({
                    ...base,
                    parent: container,
                    name: "Text",
                    x: t.x - bounds.x,
                    y: t.y - bounds.y,
                    width: t.width,
                    height: t.height,
                    radius: 0,
                    fill: ink,
                    text: child.textContent.trim(),
                    fontSize: parseFloat(style.fontSize)
                  })
              } else if (child.nodeType === 1) visit(child as Element, depth + 1, container)
            }
          }
          visit(root, 0)
          // Keep small overhangs (font metrics, transforms) without expanding scroll viewports.
          const visible = layers.filter((layer) => {
            let owner = layer.parent
            while (owner !== undefined) {
              if (layers[owner].clip) return false
              owner = layers[owner].parent
            }
            return true
          })
          const left = Math.min(0, ...visible.map((l) => l.x)),
            top = Math.min(0, ...visible.map((l) => l.y))
          const width = Math.max(bounds.width, ...visible.map((l) => l.x + l.width)) - left
          const height = Math.max(bounds.height, ...visible.map((l) => l.y + l.height)) - top
          for (const layer of layers) {
            layer.x -= left
            layer.y -= top
          }
          if (layers.length && bounds.width > 0 && bounds.height > 0)
            previews[entry.name.replace(/^Tact/, "")] = {
              width,
              height,
              layers
            }
        }
        const key = entry.name.replace(/^Tact/, "")
        if (!previews[key]?.layers.some((l) => l.fill || l.stroke || l.svg || l.text))
          previews[key] = auxiliaryPreview(key)!
        if (previews[key])
          previews[key].interactive = entry.props.some((p) => p.name === "disabled")
        if (!previews[key]) {
          console.warn("Unable to capture " + entry.name)
          throw Error("Unable to capture " + entry.name)
        }
        done++
        progress(done)
      }
    } finally {
      frame.remove()
    }
  }
  await Promise.all(Array.from({ length: Math.min(4, entries.length) }, worker))
  return previews
}
