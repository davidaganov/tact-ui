import { ICON_NAMES, type IconName, iconSvg, SYMBOL_TO_ICON } from "./icons"
import { recipes, selectedRecipes } from "./recipes"
import type { Color, Kit } from "./schema"

function validate(k: Kit) {
  const invalid = () => {
    throw Error("Invalid TactUI kit. Export a new file from Theme Studio.")
  }
  if (
    !k ||
    (k.version !== 1 && k.version !== 2) ||
    (k.version === 2 && !k.plan) ||
    typeof k.preset !== "string" ||
    typeof k.fonts?.body !== "string" ||
    typeof k.fonts.display !== "string"
  )
    invalid()
  const color = (c: Color) =>
    c && [c.r, c.g, c.b, c.a].every((v) => Number.isFinite(v) && v >= 0 && v <= 1)
  for (const [name, pair] of Object.entries(k.colors))
    if (
      !/^[a-z0-9-]+$/.test(name) ||
      !Array.isArray(pair) ||
      pair.length !== 2 ||
      !pair.every(color)
    )
      invalid()
  for (const [name, n] of Object.entries(k.numbers))
    if (!/^[a-z0-9-]+$/.test(name) || !Number.isFinite(n) || Math.abs(n) > 100000 || k.colors[name])
      invalid()
  for (const s of Object.values(k.shadows))
    if (!color(s.color) || ![s.x, s.y, s.blur, s.spread].every(Number.isFinite)) invalid()
  for (const key of ["primary", "fg", "bg", "surface", "primary-on", "border-200"])
    if (!k.colors[key]) invalid()
  for (const rows of Object.values(recipes))
    for (const r of rows()) {
      for (const key of [r.fill, r.border, r.ink, r.swatch, r.accent, r.graphic?.color])
        if (key && !k.colors[key]) invalid()
      for (const key of [r.padding, r.height, r.radius])
        if (key && !(k.numbers[key] >= 0)) invalid()
    }
}

async function generate(k: Kit) {
  validate(k)
  const plan = k.plan
  const include = (key: string) => !plan || !!plan.groups[key]
  const night = plan?.mode === "Dark"
  const sections: SectionNode[] = []
  const pages: PageNode[] = []
  const original = figma.currentPage
  const name = "TactUI / " + k.preset
  const fonts = await figma.listAvailableFontsAsync()
  const warnings: string[] = []
  function font(family: string, weight: number) {
    const style =
      weight >= 800
        ? "Extra Bold"
        : weight >= 700
          ? "Bold"
          : weight >= 600
            ? "Semi Bold"
            : weight >= 500
              ? "Medium"
              : "Regular"
    const match = fonts.find(
      (f) =>
        f.fontName.family === family &&
        f.fontName.style.replace(/ /g, "") === style.replace(/ /g, "")
    )
    if (!match && !warnings.includes(family)) warnings.push(family)
    return match?.fontName ?? { family: "Inter", style }
  }
  const body = font(k.fonts.body, k.numbers["body-weight"])
  const heading = font(k.fonts.display, k.numbers["heading-weight"])
  const button = font(k.fonts.body, k.numbers["button-weight"])
  const symbol = { family: "Inter", style: "Regular" }
  await Promise.all([body, heading, button, symbol].map((f) => figma.loadFontAsync(f)))
  const collection = figma.variables.createVariableCollection(name)
  const root = figma.createFrame()
  const styles: BaseStyle[] = []
  try {
    root.name = name
    const existing = figma.currentPage.children.filter((child) => child !== root)
    root.x = existing.length
      ? Math.round(Math.max(...existing.map((child) => child.x + child.width)) + 240)
      : 0
    root.y = 0
    root.clipsContent = false
    const light = collection.defaultModeId
    collection.renameMode(light, night ? "Dark" : "Light")
    let dark: string | undefined
    try {
      if (!plan || plan.mode === "Both") dark = collection.addMode("Dark")
    } catch {
      /* single-mode plan */
    }
    const vars = new Map<string, Variable>()
    for (const [key, pair] of Object.entries(k.colors)) {
      const v = figma.variables.createVariable("Color/" + key, collection, "COLOR")
      v.setValueForMode(light, pair[night ? 1 : 0])
      if (dark) v.setValueForMode(dark, pair[1])
      vars.set(key, v)
    }
    for (const [key, value] of Object.entries(k.numbers)) {
      const v = figma.variables.createVariable("Number/" + key, collection, "FLOAT")
      v.setValueForMode(light, value)
      if (dark) v.setValueForMode(dark, value)
      vars.set(key, v)
    }
    function paint(key: string) {
      const { r, g, b } = k.colors[key][night ? 1 : 0]
      return figma.variables.setBoundVariableForPaint(
        { type: "SOLID", color: { r, g, b } },
        "color",
        vars.get(key)!
      )
    }
    root.fills = [paint("bg")]
    const effects = new Map<string, EffectStyle>()
    for (const [key, s] of Object.entries(k.shadows)) {
      const style = figma.createEffectStyle()
      styles.push(style)
      style.name = name + "/" + key
      style.effects = [
        figma.variables.setBoundVariableForEffect(
          {
            type: "DROP_SHADOW",
            visible: true,
            blendMode: "NORMAL",
            color: s.color,
            offset: { x: s.x, y: s.y },
            radius: s.blur,
            spread: s.spread
          },
          "color",
          vars.get("effect-" + key)!
        )
      ]
      effects.set(key, style)
    }
    const texts = new Map<string, TextStyle>()
    async function label(
      parent: FrameNode | ComponentNode,
      value: string,
      ink: string,
      face = body,
      size = 14
    ) {
      const node = figma.createText()
      parent.appendChild(node)
      node.name = value
      const key = face.family + "/" + face.style + "/" + size
      let style = texts.get(key)
      if (!style) {
        style = figma.createTextStyle()
        styles.push(style)
        style.name = name + "/" + key
        style.fontName = face
        style.fontSize = size * (k.numbers["type-scale"] || 1)
        texts.set(key, style)
      }
      await node.setTextStyleIdAsync(style.id)
      node.characters = value
      node.fills = [paint(ink)]
      return node
    }
    let y = 40
    const panels: { heading: TextNode; content: SceneNode; width: number; height: number }[] = []
    const masters = new Map<string, ComponentNode>()
    const iconMasters = new Map<IconName, ComponentNode>()
    const ensureIconMaster = (iconName: IconName) => {
      const existing = iconMasters.get(iconName)
      if (existing) return existing
      const comp = figma.createComponent()
      root.appendChild(comp)
      comp.name = "Name=" + iconName
      comp.resize(24, 24)
      comp.fills = []
      const svg = figma.createNodeFromSvg(iconSvg(iconName))
      comp.appendChild(svg)
      svg.name = iconName
      svg.resize(24, 24)
      svg.x = 0
      svg.y = 0
      svg.constraints = { horizontal: "SCALE", vertical: "SCALE" }
      for (const child of svg.findAll((layer) => layer.type === "VECTOR")) {
        if (child.type === "VECTOR") {
          child.constraints = { horizontal: "SCALE", vertical: "SCALE" }
          if (child.strokes.length) child.strokes = [paint("fg")]
        }
      }
      iconMasters.set(iconName, comp)
      return comp
    }
    const placeIcon = (
      parent: FrameNode | ComponentNode,
      iconName: IconName,
      ink = "fg-500",
      size = 16
    ) => {
      const instance = ensureIconMaster(iconName).createInstance()
      parent.appendChild(instance)
      instance.name = "Icon / " + iconName
      instance.resize(size, size)
      for (const child of instance.findAll((layer) => layer.type === "VECTOR")) {
        if (child.type === "VECTOR" && child.strokes.length) child.strokes = [paint(ink)]
      }
      return instance
    }
    if (include("Icon")) {
      for (const iconName of ICON_NAMES) ensureIconMaster(iconName)
    }
    for (const kind of Object.keys(recipes)) {
      if (!include(kind)) continue
      const rows = selectedRecipes(kind, plan)
      const stateColumns = new Set(rows.map((r) => r.axes.State).filter(Boolean)).size
      const title = await label(root, kind, "fg", heading, 22)
      title.x = 40
      title.y = y
      y += title.height + 24
      const nodes: ComponentNode[] = []
      const columns = stateColumns || (kind === "Alert" ? 4 : 2)
      let dx = 0,
        dy = 0,
        rowHeight = 0,
        maxWidth = 0
      for (const r of rows) {
        const node = figma.createComponent()
        root.appendChild(node)
        nodes.push(node)
        node.name = Object.entries(r.axes)
          .map(([key, value]) => key + "=" + value)
          .join(", ")
        node.clipsContent = false
        node.layoutMode = r.title || r.multiline ? "VERTICAL" : "HORIZONTAL"
        node.primaryAxisSizingMode = "AUTO"
        node.counterAxisSizingMode = "AUTO"
        node.counterAxisAlignItems = r.title || r.multiline ? "MIN" : "CENTER"
        node.primaryAxisAlignItems = "CENTER"
        node.itemSpacing = 8
        node.fills = r.fill ? [paint(r.fill)] : []
        if (r.border) {
          node.strokes = [paint(r.border)]
          node.strokeWeight = r.axes.State === "Focus" ? 2 : 1
          node.strokeAlign = "INSIDE"
        }
        if (r.axes.State === "Disabled") node.opacity = 0.5
        if (r.radius) node.setBoundVariable("cornerRadius", vars.get(r.radius)!)
        if (r.padding) {
          node.setBoundVariable("paddingLeft", vars.get(r.padding)!)
          node.setBoundVariable("paddingRight", vars.get(r.padding)!)
          if (r.title) {
            node.setBoundVariable("paddingTop", vars.get(r.padding)!)
            node.setBoundVariable("paddingBottom", vars.get(r.padding)!)
          }
        }
        if (r.shadow && effects.has(r.shadow))
          await node.setEffectStyleIdAsync(effects.get(r.shadow)!.id)
        if (r.indicator) {
          const toggle = r.indicator === "switch"
          const height = toggle ? k.numbers["control-h-xs"] : 20
          const width = toggle ? 2 * height - 4 : height
          const control = figma.createFrame()
          node.appendChild(control)
          control.clipsContent = false
          control.name = toggle ? "Track" : "Radio indicator"
          control.resize(width, height)
          control.fills = toggle
            ? [
                paint(
                  r.mark
                    ? r.axes.State === "Hover"
                      ? "primary-hover"
                      : "primary"
                    : r.axes.State === "Hover"
                      ? "border-300"
                      : "border-200"
                )
              ]
            : []
          control.strokes =
            r.axes.State === "Focus" ? [paint("primary")] : toggle ? [] : [paint("border-200")]
          control.strokeWeight = r.axes.State === "Focus" ? 2 : 1
          control.strokeAlign = "INSIDE"
          if (toggle) {
            control.setBoundVariable("cornerRadius", vars.get("radius-control")!)
          } else {
            control.cornerRadius = 9999
          }
          if (toggle || r.mark) {
            const thumb = figma.createRectangle()
            control.appendChild(thumb)
            thumb.name = toggle ? "Thumb" : "Selected dot"
            const size = toggle ? height - 4 : 10
            thumb.resize(size, size)
            thumb.x = toggle ? (r.mark ? width - size - 2 : 2) : (width - size) / 2
            thumb.y = (height - size) / 2
            thumb.fills = [paint(toggle ? "surface" : "primary")]
            thumb.cornerRadius = toggle
              ? Math.max(0, Math.min(size / 2, k.numbers["radius-control"] - 2))
              : 9999
          }
        } else if (r.mark !== undefined) {
          const box = figma.createFrame()
          node.appendChild(box)
          box.name = "Check"
          box.resize(18, 18)
          box.layoutMode = "HORIZONTAL"
          box.primaryAxisSizingMode = "FIXED"
          box.counterAxisSizingMode = "FIXED"
          box.primaryAxisAlignItems = "CENTER"
          box.counterAxisAlignItems = "CENTER"
          box.fills = [paint(r.mark ? "primary" : "surface")]
          box.strokes = [
            paint(
              r.axes.State === "Focus"
                ? "primary"
                : r.axes.State === "Hover"
                  ? "border-400"
                  : r.mark
                    ? "primary"
                    : "border-200"
            )
          ]
          box.strokeWeight = r.axes.State === "Focus" ? 2 : 1.5
          box.setBoundVariable("cornerRadius", vars.get("radius-xs")!)
          if (r.mark) {
            const markIcon = SYMBOL_TO_ICON[r.mark]
            if (markIcon) placeIcon(box, markIcon, "primary-on", 12)
            else await label(box, r.mark, "primary-on", symbol, 13)
          }
        }
        if (r.inset) {
          node.paddingTop = node.paddingBottom = r.inset
          node.paddingLeft = node.paddingRight = r.inset * 2
        }
        if (r.swatch) {
          const sample = figma.createRectangle()
          node.appendChild(sample)
          sample.name = "Color sample"
          const side = k.numbers["control-h-md"] - 2 * k.numbers["control-inset-md"]
          sample.resize(side, side)
          sample.fills = [paint(r.swatch)]
          sample.cornerRadius = Math.max(
            0,
            k.numbers["input-radius"] - k.numbers["control-inset-md"]
          )
        }
        if (r.dot) {
          const dot = figma.createRectangle()
          node.appendChild(dot)
          dot.name = "Status indicator"
          dot.resize(6, 6)
          dot.fills = [paint("primary")]
          dot.setBoundVariable("cornerRadius", vars.get("radius-xs")!)
        }
        if (r.leading) {
          const leadIcon = SYMBOL_TO_ICON[r.leading]
          if (leadIcon) {
            placeIcon(node, leadIcon, r.ink === "fg" ? "fg-500" : r.ink, 16)
          } else if (r.leading.includes("⌄")) {
            const prefix = r.leading.replace("⌄", "").trim()
            if (prefix) await label(node, prefix, "fg-500", body, 14)
            placeIcon(node, "ChevronDown", "fg-500", 14)
          } else {
            await label(node, r.leading, "fg-500", symbol, 16)
          }
        }
        const headingText = r.title
          ? await label(
              node,
              r.title,
              kind === "Alert" || kind === "ToastItem" ? r.ink : "fg",
              heading,
              18
            )
          : undefined
        const text = await label(
          node,
          r.text,
          r.ink,
          kind === "Button" ? button : body,
          r.fontSize ?? (r.axes.Size === "sm" ? 12 : r.axes.Size === "lg" ? 16 : 14)
        )
        text.name = "Label"
        if (r.axes.Variant === "Link" && r.axes.State === "Hover") text.textDecoration = "UNDERLINE"
        if (r.trailing) {
          if (r.trailing.includes("✓") && r.trailing.includes("×")) {
            placeIcon(node, "Check", "success-ink", 14)
            placeIcon(node, "X", "fg-500", 14)
          } else {
            const trailIcon = SYMBOL_TO_ICON[r.trailing]
            if (trailIcon) placeIcon(node, trailIcon, "fg-500", 16)
            else await label(node, r.trailing, "fg-500", symbol, 16)
          }
        }
        if (kind === "Input" || kind === "Select" || r.width) {
          if (r.title) {
            node.counterAxisSizingMode = "FIXED"
            node.resize(r.width ?? 280, node.height)
            for (const line of [headingText!, text]) {
              line.layoutSizingHorizontal = "FILL"
              line.textAutoResize = "HEIGHT"
            }
          } else {
            node.primaryAxisSizingMode = "FIXED"
            node.resize(r.width ?? 280, node.height)
            text.layoutGrow = 1
            if (kind === "NumberField") text.textAlignHorizontal = "CENTER"
          }
        }
        if (r.multiline) {
          node.primaryAxisAlignItems = "MIN"
          node.paddingTop = node.paddingBottom = 10
          node.minHeight = 96
          text.layoutGrow = 0
          text.layoutSizingHorizontal = "FILL"
          text.textAutoResize = "HEIGHT"
        }
        if (r.height) {
          node.counterAxisSizingMode = "FIXED"
          node.setBoundVariable("height", vars.get(r.height)!)
        }
        if (r.accent) {
          const stripe = figma.createRectangle()
          node.appendChild(stripe)
          stripe.name = "Accent"
          stripe.layoutPositioning = "ABSOLUTE"
          stripe.fills = [paint(r.accent)]
          stripe.resize(2, Math.max(1, node.height - 16))
          stripe.x = 8
          stripe.y = 8
          stripe.constraints = { horizontal: "MIN", vertical: "STRETCH" }
        }
        if (r.graphic) {
          const { width, height, color, fraction, offset, ring } = r.graphic
          text.visible = false
          node.layoutMode = "NONE"
          node.resize(width, height)
          node.fills = [paint(color)]
          if (ring) {
            node.fills = []
            for (const active of [false, true]) {
              const arc = figma.createEllipse()
              node.appendChild(arc)
              arc.name = active ? "Active arc" : "Track"
              arc.resize(width, height)
              arc.fills = [paint(active ? "primary" : color)]
              arc.arcData = {
                startingAngle: -Math.PI / 2,
                endingAngle: active ? 0 : (3 * Math.PI) / 2,
                innerRadius: (width - 8) / width
              }
            }
          }
          if (fraction) {
            const fill = figma.createRectangle()
            node.appendChild(fill)
            fill.name = "Progress fill"
            fill.fills = [paint("primary")]
            fill.resize(width * fraction, height)
            fill.x = width * (offset ?? 0)
            fill.constraints = { horizontal: "SCALE", vertical: "STRETCH" }
          }
        }
        if ((nodes.length - 1) % columns === 0 && dx) {
          dy += rowHeight + 24
          dx = 0
          rowHeight = 0
        }
        node.x = 40 + dx
        node.y = y + dy
        dx += node.width + 28
        rowHeight = Math.max(rowHeight, node.height)
        maxWidth = Math.max(maxWidth, dx)
      }
      const columnWidth = Math.max(...nodes.map((n) => n.width)) + 28
      for (const [i, node] of nodes.entries()) node.x = 40 + (i % columns) * columnWidth
      const set = nodes.length === 1 ? nodes[0] : figma.combineAsVariants(nodes, root)
      const prop = rows[0].graphic
        ? undefined
        : set.addComponentProperty("Label", "TEXT", rows[0].text)
      for (const [i, node] of nodes.entries()) {
        const text = node.children.find((n) => n.name === "Label")!
        if (prop && rows[i].text === rows[0].text) {
          text.componentPropertyReferences = { characters: prop }
        }
        if (rows[i].axes.State === "Default") {
          const hover = nodes[i + 1]
          if (hover && rows[i + 1].axes.State === "Hover")
            await node.setReactionsAsync([
              {
                trigger: { type: "ON_HOVER" },
                actions: [
                  {
                    type: "NODE",
                    destinationId: hover.id,
                    navigation: "CHANGE_TO",
                    transition: null,
                    preserveScrollPosition: false
                  }
                ]
              }
            ])
        }
      }
      masters.set(
        kind,
        nodes[rows.findIndex((r) => r.axes.Size === "md" && r.axes.State === "Default")] ?? nodes[0]
      )
      set.name = kind
      set.x = 40
      set.y = y
      y += set.height + 64
      panels.push({
        heading: title,
        content: set,
        width: set.width,
        height: set.height
      })
    }
    if (plan && include("ToastContainer")) {
      const toast = masters.get("ToastItem")
      if (toast) {
        const node = figma.createComponent()
        root.appendChild(node)
        node.name = "ToastContainer"
        node.layoutMode = "VERTICAL"
        node.counterAxisSizingMode = "AUTO"
        node.itemSpacing = 8
        node.fills = []
        const set = toast.parent?.type === "COMPONENT_SET" ? toast.parent : undefined
        for (const tone of ["success", "primary"]) {
          const match = set?.children.find(
            (child) =>
              child.type === "COMPONENT" &&
              child.variantProperties?.Tone === tone &&
              child.variantProperties.Variant === "Solid"
          )
          const instance = (match?.type === "COMPONENT" ? match : toast).createInstance()
          node.appendChild(instance)
          instance.name = tone === "success" ? "Success notification" : "Information notification"
          instance.isExposedInstance = true
        }
        masters.set(node.name, node)
        panels.push({
          heading: await label(root, node.name, "fg", heading, 22),
          content: node,
          width: node.width,
          height: node.height
        })
      }
    }
    if (plan && include("LoadingScreen")) {
      const spinner = masters.get("Spinner")
      if (spinner) {
        const large =
          spinner.parent?.type === "COMPONENT_SET"
            ? spinner.parent.children.find(
                (n) => n.type === "COMPONENT" && n.variantProperties?.SizePx === "64"
              )
            : undefined
        const node = figma.createComponent()
        root.appendChild(node)
        node.name = "LoadingScreen"
        node.layoutMode = "VERTICAL"
        node.primaryAxisAlignItems = node.counterAxisAlignItems = "CENTER"
        node.resize(480, 280)
        node.fills = [paint("bg")]
        node.appendChild((large?.type === "COMPONENT" ? large : spinner).createInstance())
        masters.set(node.name, node)
        panels.push({
          heading: await label(root, node.name, "fg", heading, 22),
          content: node,
          width: node.width,
          height: node.height
        })
      }
    }
    if (plan) {
      const examples: Record<
        string,
        {
          triggers: string[]
          entries?: string[][]
          content?: string
          search?: string
          field?: boolean
        }
      > = {
        FilterMenu: {
          triggers: ["Filters"],
          entries: [
            ["✓", "Status: Active"],
            ["", "Team: All teams"],
            ["", "Clear filters"]
          ]
        },
        FilterMenuField: {
          triggers: ["All teams"],
          field: true,
          search: "Find a team…",
          entries: [
            ["✓", "All teams"],
            ["", "Design"],
            ["", "Engineering"]
          ]
        },
        SortingMenu: {
          triggers: ["Sort by"],
          entries: [
            ["●", "Recently updated"],
            ["○", "Name A–Z"],
            ["○", "Name Z–A"]
          ]
        },
        SearchSelect: {
          triggers: ["Design"],
          search: "Search teams…",
          field: true,
          entries: [
            ["✓", "Design"],
            ["", "Engineering"],
            ["", "Product"]
          ]
        },
        Autocomplete: {
          triggers: ["Ber"],
          field: true,
          entries: [
            ["", "Berlin"],
            ["", "Bern"],
            ["", "Bergen"]
          ]
        },
        MultiSelectPopover: {
          triggers: ["Choose teams"],
          search: "Search teams…",
          entries: [
            ["☑", "Design"],
            ["☐", "Engineering"],
            ["☐", "Product"]
          ]
        },
        Menubar: {
          triggers: ["File", "Edit", "View"],
          entries: [
            ["", "New document"],
            ["", "Open…"],
            ["", "Export…"]
          ]
        },
        Dropdown: {
          triggers: ["View options"],
          entries: [
            ["✓", "Show details"],
            ["●", "List view"],
            ["○", "Grid view"]
          ]
        },
        ContextMenu: {
          triggers: ["Project notes"],
          entries: [
            ["", "Rename"],
            ["", "Duplicate"],
            ["", "Delete"]
          ]
        },
        Popover: { triggers: ["Open popover"], content: "Popover content" },
        HoverCard: { triggers: ["Project owner"], content: "Casey Morgan · Project administrator" },
        Tooltip: { triggers: ["Save"], content: "Save changes" }
      }
      for (const [kind, example] of Object.entries(examples)) {
        if (!include(kind)) continue
        const hover = kind === "HoverCard" || kind === "Tooltip"
        const caption = await label(root, kind, "fg", heading, 22)
        const variants: ComponentNode[] = []
        const triggers: FrameNode[] = []
        const menuItems: TextNode[] = []
        for (const open of [false, true]) {
          const isTooltip = kind === "Tooltip"
          const node = figma.createComponent()
          root.appendChild(node)
          node.name = open ? "State=Open" : "State=Closed"
          node.layoutMode = "VERTICAL"
          node.counterAxisSizingMode = "AUTO"
          if (isTooltip) node.counterAxisAlignItems = "CENTER"
          node.itemSpacing = 6
          node.fills = []
          node.clipsContent = false
          variants.push(node)
          if (isTooltip && open && example.content) {
            const tooltipWrap = figma.createFrame()
            node.appendChild(tooltipWrap)
            tooltipWrap.name = "Tooltip"
            tooltipWrap.layoutMode = "VERTICAL"
            tooltipWrap.primaryAxisSizingMode = tooltipWrap.counterAxisSizingMode = "AUTO"
            tooltipWrap.counterAxisAlignItems = "CENTER"
            tooltipWrap.itemSpacing = 0
            tooltipWrap.fills = []
            tooltipWrap.clipsContent = false

            const bubble = figma.createFrame()
            tooltipWrap.appendChild(bubble)
            bubble.name = "Tooltip content"
            bubble.layoutMode = "HORIZONTAL"
            bubble.primaryAxisSizingMode = bubble.counterAxisSizingMode = "AUTO"
            bubble.counterAxisAlignItems = "CENTER"
            bubble.paddingTop = bubble.paddingBottom = 6
            bubble.paddingLeft = bubble.paddingRight = 12
            bubble.fills = [paint("fg-900")]
            bubble.setBoundVariable(
              "cornerRadius",
              (vars.get("dropdown-radius") ?? vars.get("input-radius"))!
            )
            const shadow = effects.get("shadow-3")
            if (shadow) await bubble.setEffectStyleIdAsync(shadow.id)
            const text = await label(bubble, example.content, "surface", body, 12)
            menuItems.push(text)

            const arrow = figma.createVector()
            tooltipWrap.appendChild(arrow)
            arrow.name = "Arrow"
            arrow.vectorPaths = [{ windingRule: "NONZERO", data: "M 0 0 L 10 0 L 5 5 Z" }]
            arrow.resize(10, 5)
            arrow.fills = [paint("fg-900")]
            arrow.strokes = []
          }
          const multiTrigger = example.triggers.length > 1
          const triggerHost = multiTrigger ? figma.createFrame() : node
          if (multiTrigger) {
            node.appendChild(triggerHost)
            triggerHost.name = "Triggers"
            triggerHost.layoutMode = "HORIZONTAL"
            triggerHost.counterAxisSizingMode = "AUTO"
            triggerHost.itemSpacing =
              triggerHost.paddingTop =
              triggerHost.paddingRight =
              triggerHost.paddingBottom =
              triggerHost.paddingLeft =
                4
            triggerHost.fills = [paint("surface")]
            triggerHost.strokes = [paint("border-200")]
            triggerHost.setBoundVariable("cornerRadius", vars.get("button-radius")!)
          }
          for (const [index, name] of example.triggers.entries()) {
            const trigger = figma.createFrame()
            triggerHost.appendChild(trigger)
            trigger.name = name
            trigger.layoutMode = "HORIZONTAL"
            trigger.primaryAxisSizingMode = "AUTO"
            trigger.counterAxisAlignItems = "CENTER"
            trigger.itemSpacing = 8
            if (multiTrigger) {
              trigger.fills = open && index === 0 ? [paint("surface-200")] : []
              trigger.setBoundVariable("height", vars.get("control-h-sm")!)
              trigger.setBoundVariable("paddingLeft", vars.get("control-px-sm")!)
              trigger.setBoundVariable("paddingRight", vars.get("control-px-sm")!)
              trigger.cornerRadius = Math.max(0, k.numbers["button-radius"] - 4)
            } else {
              trigger.fills = [paint(open ? "surface-100" : example.field ? "field-bg" : "surface")]
              trigger.strokes = [
                paint(open ? "primary" : example.field ? "field-border" : "border-200")
              ]
              trigger.strokeWeight = open ? 1.5 : 1
              trigger.setBoundVariable("height", vars.get("control-h-md")!)
              trigger.setBoundVariable("paddingLeft", vars.get("control-px-md")!)
              trigger.setBoundVariable("paddingRight", vars.get("control-px-md")!)
              trigger.setBoundVariable(
                "cornerRadius",
                vars.get(example.field ? "input-radius" : "button-radius")!
              )
            }
            const triggerLabel = await label(trigger, name, "fg", example.field ? body : button)
            if (example.field) {
              trigger.primaryAxisSizingMode = "FIXED"
              trigger.resize(220, trigger.height)
              triggerLabel.layoutGrow = 1
            }
            if (kind === "Dropdown" || kind === "SearchSelect")
              placeIcon(trigger, "ChevronDown", "fg-500", 16)
            if (index === 0) triggers.push(trigger)
          }
          if (open && !isTooltip) {
            const dropdownOuter = k.numbers["dropdown-radius"] ?? k.numbers["input-radius"] ?? 8
            const itemRadius = Math.max(0, dropdownOuter - 4)
            const menu = figma.createFrame()
            node.appendChild(menu)
            menu.name = "Menu"
            menu.layoutMode = "VERTICAL"
            menu.counterAxisSizingMode = "FIXED"
            menu.resize(example.field || example.search ? 228 : 196, 100)
            menu.primaryAxisSizingMode = "AUTO"
            menu.paddingTop = menu.paddingRight = menu.paddingBottom = menu.paddingLeft = 4
            menu.itemSpacing = 2
            menu.fills = [paint("surface")]
            menu.strokes = [paint("border-200")]
            menu.setBoundVariable(
              "cornerRadius",
              (vars.get("dropdown-radius") ?? vars.get("input-radius"))!
            )
            const shadow = effects.get("shadow-3")
            if (shadow) await menu.setEffectStyleIdAsync(shadow.id)
            if (example.search) {
              const search = figma.createFrame()
              menu.appendChild(search)
              search.name = "Search field"
              search.layoutMode = "HORIZONTAL"
              search.layoutSizingHorizontal = "FILL"
              search.counterAxisSizingMode = "AUTO"
              search.paddingTop = search.paddingBottom = 8
              search.paddingLeft = search.paddingRight = 10
              search.fills = [paint("field-bg")]
              search.strokes = [paint("field-border")]
              search.cornerRadius = itemRadius
              menuItems.push(await label(search, example.search, "fg-500", body))
            }
            if (example.content) {
              menu.name = kind + " content"
              menu.paddingTop = menu.paddingBottom = 12
              menu.paddingLeft = menu.paddingRight = 16
              menu.counterAxisSizingMode = "AUTO"
              const text = await label(menu, example.content, "fg", body, 14)
              menuItems.push(text)
            }
            const entries = example.entries ?? []
            for (const [index, [mark, value]] of entries.entries()) {
              const item = figma.createFrame()
              menu.appendChild(item)
              item.name = value
              item.layoutMode = "HORIZONTAL"
              item.layoutSizingHorizontal = "FILL"
              item.counterAxisSizingMode = "AUTO"
              item.counterAxisAlignItems = "CENTER"
              item.itemSpacing = 8
              item.paddingTop = item.paddingBottom = 8
              item.paddingLeft = item.paddingRight = 10
              item.fills = index === 0 ? [paint("surface-100")] : []
              item.cornerRadius = itemRadius
              if (mark === "●" || mark === "○") {
                const radio = figma.createFrame()
                item.appendChild(radio)
                radio.name = mark === "●" ? "Radio selected" : "Radio unselected"
                radio.resize(14, 14)
                radio.cornerRadius = 9999
                radio.fills = mark === "●" ? [paint("primary")] : []
                radio.strokes = [paint("primary")]
                radio.strokeWeight = 1.5
                radio.strokeAlign = "INSIDE"
              } else if (mark) {
                const markIcon = SYMBOL_TO_ICON[mark]
                if (markIcon) placeIcon(item, markIcon, "primary-ink", 14)
                else await label(item, mark, "primary-ink", symbol)
              }
              menuItems.push(await label(item, value, "fg", body))
            }
          }
        }
        variants[1].x = variants[0].width + 32
        const set = figma.combineAsVariants(variants, root)
        set.name = kind
        for (const [index, title] of menuItems.entries()) {
          title.componentPropertyReferences = {
            characters: set.addComponentProperty("Item " + (index + 1), "TEXT", title.characters)
          }
        }
        for (const [index, trigger] of triggers.entries()) {
          if (hover && index === 1) continue
          await trigger.setReactionsAsync([
            {
              trigger: { type: hover ? "ON_HOVER" : "ON_CLICK" },
              actions: [
                {
                  type: "NODE",
                  destinationId: variants[1 - index].id,
                  navigation: "CHANGE_TO",
                  transition: null,
                  preserveScrollPosition: false
                }
              ]
            }
          ])
        }
        masters.set(kind, variants[0])
        panels.push({ heading: caption, content: set, width: set.width, height: set.height })
      }
    }
    if (plan) {
      const controls = {
        Breadcrumb: { labels: ["Workspace", "Projects", "Design system"], selected: [2] },
        TableOfContents: { labels: ["Overview", "Installation", "Usage"], selected: [0, 1, 2] },
        Pagination: { labels: ["‹", "1", "2", "3", "…", "8", "›"], selected: [1, 2, 3] },
        TabStrip: { labels: ["Overview", "Activity", "Settings"], selected: [0, 1, 2] },
        PillGroup: { labels: ["All teams", "Design", "Engineering"], selected: [0, 1, 2] },
        PillSwitcher: { labels: ["Published", "Draft", "Modified"], selected: [0, 1, 2] }
      }
      for (const [kind, { labels, selected }] of Object.entries(controls)) {
        if (!include(kind)) continue
        const nodes: ComponentNode[] = []
        const buttons: FrameNode[][] = []
        const captions: TextNode[][] = []
        const strip = kind === "TabStrip"
        const pagination = kind === "Pagination"
        const breadcrumb = kind === "Breadcrumb"
        const contents = kind === "TableOfContents"
        for (const selectedIndex of selected) {
          const node = figma.createComponent()
          root.appendChild(node)
          node.name = "Active=" + labels[selectedIndex]
          node.layoutMode = contents ? "VERTICAL" : "HORIZONTAL"
          node.primaryAxisSizingMode = node.counterAxisSizingMode = "AUTO"
          if (!contents) node.layoutWrap = "WRAP"
          node.itemSpacing = node.counterAxisSpacing = strip ? 4 : 8
          node.fills = strip ? [paint("surface-200")] : breadcrumb ? [paint("surface")] : []
          if (breadcrumb) {
            node.counterAxisAlignItems = "CENTER"
            node.strokes = [paint("border-200")]
            node.paddingLeft = node.paddingRight = 12
            node.paddingTop = node.paddingBottom = 6
            node.setBoundVariable("cornerRadius", vars.get("card-radius")!)
          }
          if (strip) {
            node.paddingTop = node.paddingRight = node.paddingBottom = node.paddingLeft = 4
            node.setBoundVariable("cornerRadius", vars.get("radius-control")!)
          }
          const variantButtons: FrameNode[] = []
          const variantCaptions: TextNode[] = []
          for (const [index, value] of labels.entries()) {
            const active = index === selectedIndex
            if (breadcrumb && index > 0) placeIcon(node, "ChevronRight", "fg-500", 14)
            const item = figma.createFrame()
            node.appendChild(item)
            item.name = value
            item.layoutMode = "HORIZONTAL"
            item.primaryAxisSizingMode = "AUTO"
            item.primaryAxisAlignItems = item.counterAxisAlignItems = "CENTER"
            item.itemSpacing = 6
            const inset = vars.get("control-px-sm")!
            item.setBoundVariable("paddingLeft", inset)
            item.setBoundVariable("paddingRight", inset)
            item.setBoundVariable("height", vars.get(pagination ? "control-h-sm" : "control-h-xs")!)
            item.setBoundVariable(
              "cornerRadius",
              vars.get(pagination ? "button-radius" : "radius-control")!
            )
            item.fills =
              breadcrumb || contents
                ? contents && active
                  ? [paint("surface-100")]
                  : []
                : active
                  ? [paint("primary")]
                  : strip || pagination
                    ? []
                    : [paint("surface")]
            if (contents) item.strokes = [paint(active ? "primary" : "border-200")]
            if (!strip && !breadcrumb && !contents && (!pagination || active))
              item.strokes = [paint(active ? "primary" : "border-200")]
            if (pagination && index === 0 && selectedIndex === 1) item.opacity = 0.5
            if (kind === "PillSwitcher") {
              const dot = figma.createEllipse()
              item.appendChild(dot)
              dot.name = "Status"
              dot.resize(6, 6)
              dot.fills = [paint(active ? "primary-on" : ["success", "warning", "primary"][index])]
            }
            variantCaptions.push(
              await label(
                item,
                value,
                breadcrumb || contents ? (active ? "fg" : "fg-500") : active ? "primary-on" : "fg",
                body,
                13
              )
            )
            variantButtons.push(item)
          }
          node.y = nodes.reduce((height, other) => height + other.height + 24, 0)
          nodes.push(node)
          buttons.push(variantButtons)
          captions.push(variantCaptions)
        }
        const set = nodes.length === 1 ? nodes[0] : figma.combineAsVariants(nodes, root)
        set.name = kind
        for (const [index, value] of labels.entries()) {
          const reference = set.addComponentProperty("Label " + (index + 1), "TEXT", value)
          for (const row of captions)
            row[index].componentPropertyReferences = { characters: reference }
        }
        for (const [index, row] of buttons.entries()) {
          for (const [target, position] of selected.entries()) {
            if (index === target) continue
            await row[position].setReactionsAsync([
              {
                trigger: { type: "ON_CLICK" },
                actions: [
                  {
                    type: "NODE",
                    destinationId: nodes[target].id,
                    navigation: "CHANGE_TO",
                    transition: null,
                    preserveScrollPosition: false
                  }
                ]
              }
            ])
          }
        }
        masters.set(kind, nodes[0])
        panels.push({
          heading: await label(root, kind, "fg", heading, 22),
          content: set,
          width: set.width,
          height: set.height
        })
      }
    }
    if (plan) {
      const headers = {
        PageHeader: {
          title: "Projects",
          detail: "Manage projects and collaborate with your team.",
          size: 28,
          action: "New project"
        },
        SectionHeader: { title: "Team members", detail: "", size: 18, action: "", count: "12" },
        DetailHeader: {
          title: "Design system",
          detail: "Owned by the design team",
          size: 28,
          action: "Edit project"
        },
        DetailSection: {
          title: "Project details",
          detail: "Review the information shared with your team.",
          size: 16,
          action: ""
        },
        EmptyState: {
          title: "No projects yet",
          detail: "Create a project to start organizing your team's work.",
          size: 20,
          action: "Create project"
        }
      }
      for (const [kind, example] of Object.entries(headers)) {
        if (!include(kind)) continue
        const centered = kind === "EmptyState"
        const node = figma.createComponent()
        root.appendChild(node)
        node.name = kind
        node.layoutMode = "VERTICAL"
        node.resize(centered ? 360 : 480, 100)
        node.counterAxisSizingMode = "FIXED"
        node.primaryAxisSizingMode = "AUTO"
        node.counterAxisAlignItems = centered ? "CENTER" : "MIN"
        node.itemSpacing = centered ? 12 : 6
        node.fills = []
        if (centered)
          node.paddingTop = node.paddingRight = node.paddingBottom = node.paddingLeft = 24
        const row = figma.createFrame()
        node.appendChild(row)
        row.name = "Heading"
        row.layoutMode = "HORIZONTAL"
        row.layoutSizingHorizontal = "FILL"
        row.counterAxisSizingMode = "AUTO"
        row.counterAxisAlignItems = "CENTER"
        row.itemSpacing = 12
        row.fills = []
        const title = await label(row, example.title, "fg", heading, example.size)
        title.layoutSizingHorizontal = "FILL"
        title.textAutoResize = "HEIGHT"
        if (centered) title.textAlignHorizontal = "CENTER"
        title.componentPropertyReferences = {
          characters: node.addComponentProperty("Title", "TEXT", example.title)
        }
        if ("count" in example && example.count) {
          const count = await label(row, example.count, "fg-500", body, 13)
          count.componentPropertyReferences = {
            characters: node.addComponentProperty("Count", "TEXT", example.count)
          }
        }
        if (example.detail) {
          const detail = await label(node, example.detail, "fg-500", body)
          detail.layoutSizingHorizontal = "FILL"
          detail.textAutoResize = "HEIGHT"
          if (centered) detail.textAlignHorizontal = "CENTER"
          detail.componentPropertyReferences = {
            characters: node.addComponentProperty("Description", "TEXT", example.detail)
          }
        }
        const action = masters.get("Button")
        if (example.action && action) {
          const instance = action.createInstance()
          node.appendChild(instance)
          instance.name = "Action"
          const property = Object.keys(instance.componentProperties).find((key) =>
            key.startsWith("Label#")
          )
          if (property) instance.setProperties({ [property]: example.action })
          instance.isExposedInstance = true
          instance.componentPropertyReferences = {
            visible: node.addComponentProperty("Show action", "BOOLEAN", true)
          }
        }
        masters.set(kind, node)
        panels.push({
          heading: await label(root, kind, "fg", heading, 22),
          content: node,
          width: node.width,
          height: node.height
        })
      }
    }
    if (plan) {
      for (const kind of ["Range", "SliderArea"]) {
        if (!include(kind)) continue
        const area = kind === "SliderArea"
        const nodes: ComponentNode[] = []
        const states = ["Default", "Focus", "Disabled"].filter((state) =>
          plan.states.includes(state)
        )
        for (const mode of area ? ["Point"] : ["Single", "Range"]) {
          for (const state of states) {
            const node = figma.createComponent()
            root.appendChild(node)
            node.name = (area ? "" : "Mode=" + mode + ", ") + "State=" + state
            node.resize(248, area ? 160 : 24)
            node.fills = area ? [paint("surface-100")] : []
            node.clipsContent = false
            node.opacity = state === "Disabled" ? 0.5 : 1
            if (area) {
              node.strokes = [paint("border-200")]
              node.setBoundVariable("cornerRadius", vars.get("card-radius")!)
            }
            const rectangle = (
              name: string,
              token: string,
              x: number,
              y: number,
              w: number,
              h: number
            ) => {
              const layer = figma.createRectangle()
              node.appendChild(layer)
              layer.name = name
              layer.resize(w, h)
              layer.x = x
              layer.y = y
              layer.fills = [paint(token)]
              layer.setBoundVariable("cornerRadius", vars.get("radius-xs")!)
              return layer
            }
            if (!area) {
              const track = rectangle("Track", "primary-light", 10, 9, 228, 6)
              track.constraints = { horizontal: "STRETCH", vertical: "CENTER" }
              const start = mode === "Range" ? 66 : 10
              const selection = rectangle("Selected range", "primary", start, 9, 170 - start, 6)
              selection.constraints = { horizontal: "SCALE", vertical: "CENTER" }
            }
            for (const [index, x] of (mode === "Range" ? [66, 170] : [170]).entries()) {
              const y = area ? 68 : 12
              if (state === "Focus" && index === 0) {
                const ring = rectangle("Focus ring", "primary", x - 14, y - 14, 28, 28)
                ring.fills = []
                ring.strokes = [paint("primary")]
                ring.strokeWeight = 2
                ring.constraints = { horizontal: "SCALE", vertical: area ? "SCALE" : "CENTER" }
              }
              const thumb = rectangle("Thumb " + (index + 1), "surface", x - 10, y - 10, 20, 20)
              thumb.strokes = [paint("primary")]
              thumb.strokeWeight = 2
              thumb.constraints = { horizontal: "SCALE", vertical: area ? "SCALE" : "CENTER" }
            }
            node.x = (nodes.length % states.length) * 280
            node.y = mode === "Range" ? 56 : 0
            nodes.push(node)
          }
        }
        if (!nodes.length) continue
        const set = nodes.length === 1 ? nodes[0] : figma.combineAsVariants(nodes, root)
        set.name = kind
        masters.set(kind, nodes[0])
        panels.push({
          heading: await label(root, kind, "fg", heading, 22),
          content: set,
          width: set.width,
          height: set.height
        })
      }
    }
    if (plan) {
      const gradient = (colors: readonly RGBA[], vertical = false): GradientPaint => ({
        type: "GRADIENT_LINEAR",
        gradientTransform: vertical
          ? [
              [0, 1, 0],
              [-1, 0, 1]
            ]
          : [
              [1, 0, 0],
              [0, 1, 0]
            ],
        gradientStops: colors.map((color, index) => ({
          position: index / (colors.length - 1),
          color
        }))
      })
      const hue: RGBA[] = [
        { r: 1, g: 0, b: 0, a: 1 },
        { r: 1, g: 1, b: 0, a: 1 },
        { r: 0, g: 1, b: 0, a: 1 },
        { r: 0, g: 1, b: 1, a: 1 },
        { r: 0, g: 0, b: 1, a: 1 },
        { r: 1, g: 0, b: 1, a: 1 },
        { r: 1, g: 0, b: 0, a: 1 }
      ]
      const white = { r: 1, g: 1, b: 1, a: 1 }
      const black = { r: 0, g: 0, b: 0, a: 1 }
      const primary = k.colors.primary[night ? 1 : 0]
      for (const kind of ["ColorArea", "ColorSlider"]) {
        if (!include(kind)) continue
        const area = kind === "ColorArea"
        const nodes: ComponentNode[] = []
        for (const [index, mode] of (area
          ? ["Saturation and brightness", "Saturation and lightness"]
          : ["Hue", "Saturation", "Alpha"]
        ).entries()) {
          const node = figma.createComponent()
          root.appendChild(node)
          nodes.push(node)
          node.name = (area ? "Channels=" : "Channel=") + mode
          node.resize(224, area ? 144 : 20)
          node.clipsContent = false
          node.fills = []
          const track = figma.createRectangle()
          node.appendChild(track)
          track.name = area ? "Color field" : "Channel gradient"
          track.resize(node.width, node.height)
          track.constraints = { horizontal: "STRETCH", vertical: "STRETCH" }
          track.setBoundVariable("cornerRadius", vars.get(area ? "card-radius" : "input-radius")!)
          track.fills = area
            ? [gradient([white, primary]), gradient([{ ...black, a: 0 }, black], true)]
            : [
                gradient(
                  mode === "Hue"
                    ? hue
                    : mode === "Alpha"
                      ? [{ ...primary, a: 0 }, primary]
                      : [{ r: 0.5, g: 0.5, b: 0.5, a: 1 }, primary]
                )
              ]
          if (mode === "Saturation and lightness")
            track.fills = [
              gradient([white, primary]),
              gradient([white, { ...white, a: 0 }, { ...black, a: 0 }, black], true)
            ]
          const thumb = figma.createEllipse()
          node.appendChild(thumb)
          thumb.name = "Selected color"
          thumb.resize(18, 18)
          thumb.x = 147
          thumb.y = area ? 50 : 1
          thumb.fills = [paint("primary")]
          thumb.strokes = [paint("surface")]
          thumb.strokeWeight = 2
          thumb.constraints = { horizontal: "SCALE", vertical: area ? "SCALE" : "CENTER" }
          node.y = index * (node.height + 24)
        }
        const set = figma.combineAsVariants(nodes, root)
        set.name = kind
        masters.set(kind, nodes[0])
        panels.push({
          heading: await label(root, kind, "fg", heading, 22),
          content: set,
          width: set.width,
          height: set.height
        })
      }
    }
    if (plan) {
      const swatch = masters.get("ColorSwatch")
      const swatchSet = swatch?.parent?.type === "COMPONENT_SET" ? swatch.parent : undefined
      const swatches =
        swatchSet?.children.filter((child): child is ComponentNode => child.type === "COMPONENT") ??
        (swatch ? [swatch] : [])
      if (include("ColorSwatchPicker") && swatches.length) {
        const node = figma.createComponent()
        root.appendChild(node)
        node.name = "ColorSwatchPicker"
        node.layoutMode = "HORIZONTAL"
        node.primaryAxisSizingMode = node.counterAxisSizingMode = "AUTO"
        node.itemSpacing = 8
        node.fills = []
        for (const [index, master] of swatches.entries()) {
          const choice = figma.createFrame()
          node.appendChild(choice)
          choice.name = master.variantProperties?.Color ?? "Color"
          choice.layoutMode = "HORIZONTAL"
          choice.primaryAxisSizingMode = choice.counterAxisSizingMode = "AUTO"
          choice.paddingLeft = choice.paddingRight = choice.paddingTop = choice.paddingBottom = 3
          choice.fills = []
          if (index === 0) {
            choice.strokes = [paint("primary")]
            choice.strokeWeight = 2
            choice.setBoundVariable("cornerRadius", vars.get("input-radius")!)
          }
          const instance = master.createInstance()
          choice.appendChild(instance)
          instance.isExposedInstance = true
        }
        masters.set(node.name, node)
        panels.push({
          heading: await label(root, node.name, "fg", heading, 22),
          content: node,
          width: node.width,
          height: node.height
        })
      }
      if (include("ColorPicker") && swatch) {
        const nodes: ComponentNode[] = []
        const triggers: FrameNode[] = []
        for (const open of [false, true]) {
          const node = figma.createComponent()
          root.appendChild(node)
          node.name = open ? "State=Open" : "State=Closed"
          node.layoutMode = "VERTICAL"
          node.counterAxisSizingMode = "AUTO"
          node.itemSpacing = 8
          node.fills = []
          const trigger = figma.createFrame()
          node.appendChild(trigger)
          triggers.push(trigger)
          trigger.name = "Color picker trigger"
          trigger.layoutMode = "HORIZONTAL"
          trigger.primaryAxisSizingMode = trigger.counterAxisSizingMode = "AUTO"
          trigger.counterAxisAlignItems = "CENTER"
          trigger.itemSpacing = 8
          trigger.paddingTop = trigger.paddingBottom = 6
          trigger.paddingLeft = trigger.paddingRight = 10
          trigger.fills = [paint("surface")]
          trigger.strokes = [paint(open ? "primary" : "border-200")]
          trigger.setBoundVariable("cornerRadius", vars.get("input-radius")!)
          trigger.appendChild(swatch.createInstance())
          await label(trigger, "Accent color", "fg")
          if (open) {
            const panel = figma.createFrame()
            node.appendChild(panel)
            panel.name = "Color controls"
            panel.layoutMode = "VERTICAL"
            panel.counterAxisSizingMode = "AUTO"
            panel.paddingTop = panel.paddingBottom = panel.paddingLeft = panel.paddingRight = 12
            panel.itemSpacing = 10
            panel.fills = [paint("surface")]
            panel.strokes = [paint("border-200")]
            panel.setBoundVariable("cornerRadius", vars.get("card-radius")!)
            for (const name of ["ColorArea", "ColorSlider", "ColorField", "ColorSwatchPicker"]) {
              const instance = masters.get(name)?.createInstance()
              if (!instance) continue
              panel.appendChild(instance)
              instance.name = name
              instance.isExposedInstance = true
            }
          }
          node.x = open ? nodes[0].width + 24 : 0
          nodes.push(node)
        }
        const set = figma.combineAsVariants(nodes, root)
        set.name = "ColorPicker"
        for (const [index, trigger] of triggers.entries()) {
          await trigger.setReactionsAsync([
            {
              trigger: { type: "ON_CLICK" },
              actions: [
                {
                  type: "NODE",
                  destinationId: nodes[1 - index].id,
                  navigation: "CHANGE_TO",
                  transition: null,
                  preserveScrollPosition: false
                }
              ]
            }
          ])
        }
        masters.set(set.name, nodes[0])
        panels.push({
          heading: await label(root, set.name, "fg", heading, 22),
          content: set,
          width: set.width,
          height: set.height
        })
      }
    }
    if (plan) {
      for (const kind of ["Calendar", "DateRangeCalendar"]) {
        if (!include(kind)) continue
        const range = kind === "DateRangeCalendar"
        const node = figma.createComponent()
        root.appendChild(node)
        node.name = kind
        node.layoutMode = "VERTICAL"
        node.counterAxisSizingMode = "AUTO"
        node.itemSpacing = 4
        node.paddingTop = node.paddingBottom = node.paddingLeft = node.paddingRight = 12
        node.fills = [paint("surface")]
        node.setBoundVariable("cornerRadius", vars.get("card-radius")!)
        const row = (name: string) => {
          const frame = figma.createFrame()
          node.appendChild(frame)
          frame.name = name
          frame.layoutMode = "HORIZONTAL"
          frame.primaryAxisSizingMode = frame.counterAxisSizingMode = "AUTO"
          frame.counterAxisAlignItems = "CENTER"
          frame.itemSpacing = 2
          frame.fills = []
          return frame
        }
        const toolbar = row("Month navigation")
        toolbar.layoutSizingHorizontal = "FILL"
        toolbar.primaryAxisAlignItems = "SPACE_BETWEEN"
        placeIcon(toolbar, "ChevronLeft", "fg-500", 16)
        const month = await label(toolbar, "August 2026", "fg", heading)
        month.componentPropertyReferences = {
          characters: node.addComponentProperty("Month", "TEXT", month.characters)
        }
        placeIcon(toolbar, "ChevronRight", "fg-500", 16)
        const cell = async (
          parent: FrameNode,
          name: string,
          value: string,
          ink: string,
          fill?: string
        ) => {
          const frame = figma.createFrame()
          parent.appendChild(frame)
          frame.name = name
          frame.layoutMode = "HORIZONTAL"
          frame.resize(32, 32)
          frame.primaryAxisAlignItems = frame.counterAxisAlignItems = "CENTER"
          frame.fills = fill ? [paint(fill)] : []
          frame.setBoundVariable("cornerRadius", vars.get("radius-xs")!)
          await label(frame, value, ink, body, 12)
          return frame
        }
        const weekdays = row("Weekdays")
        for (const day of ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"]) {
          await cell(weekdays, day, day, "fg-500")
        }
        for (let week = 0; week < 6; week++) {
          const line = row("Week " + (week + 1))
          for (let weekday = 0; weekday < 7; weekday++) {
            const day = week * 7 + weekday - 4
            const outside = day <= 0 || day > 31
            const number = day <= 0 ? 31 + day : day > 31 ? day - 31 : day
            const selected = day === 12 || (range && day === 17)
            const between = range && day > 12 && day < 17
            const dayCell = await cell(
              line,
              (outside ? "Adjacent month " : "Day ") + number,
              String(number),
              selected ? "primary-on" : outside ? "fg-500" : "fg",
              selected ? "primary" : between ? "primary-light" : undefined
            )
            if (outside) dayCell.opacity = 0.65
          }
        }
        masters.set(kind, node)
        panels.push({
          heading: await label(root, kind, "fg", heading, 22),
          content: node,
          width: node.width,
          height: node.height
        })
      }
    }
    if (plan) {
      for (const kind of ["DatePicker", "DateRangePicker", "TimePicker"]) {
        if (!include(kind)) continue
        const time = kind === "TimePicker"
        const range = kind === "DateRangePicker"
        const calendar = masters.get(range ? "DateRangeCalendar" : "Calendar")
        const field = masters.get(time ? "TimeField" : "DateField")
        if ((!time && !calendar) || !field) continue
        const nodes: ComponentNode[] = []
        const triggers: FrameNode[] = []
        for (const open of [false, true]) {
          const node = figma.createComponent()
          root.appendChild(node)
          node.name = open ? "State=Open" : "State=Closed"
          node.layoutMode = "VERTICAL"
          node.counterAxisSizingMode = "AUTO"
          node.itemSpacing = 6
          node.fills = []
          const trigger = figma.createFrame()
          node.appendChild(trigger)
          triggers.push(trigger)
          trigger.name = time ? "Time input and clock trigger" : "Date input and calendar trigger"
          trigger.layoutMode = "HORIZONTAL"
          trigger.primaryAxisSizingMode = trigger.counterAxisSizingMode = "AUTO"
          trigger.counterAxisAlignItems = "CENTER"
          trigger.itemSpacing = 8
          trigger.fills = []
          const input = field.createInstance()
          trigger.appendChild(input)
          input.name = time ? "Time" : "Date"
          input.isExposedInstance = true
          const property = Object.keys(input.componentProperties).find((key) =>
            key.startsWith("Label#")
          )
          if (range && property) input.setProperties({ [property]: "08/12/2026 – 08/17/2026" })
          if (range) input.resize(226, input.height)
          const button = figma.createFrame()
          trigger.appendChild(button)
          button.name = open ? "Close picker" : "Open picker"
          button.layoutMode = "HORIZONTAL"
          const size = k.numbers["input-height-md"]
          button.resize(size, size)
          button.primaryAxisAlignItems = button.counterAxisAlignItems = "CENTER"
          button.fills = [paint(open ? "surface-200" : "surface")]
          button.strokes = [paint(open ? "primary" : "border-200")]
          button.setBoundVariable("cornerRadius", vars.get("input-radius")!)
          placeIcon(button, time ? "Clock" : "Calendar", "fg-500", 16)
          if (open && time) {
            const panel = figma.createFrame()
            node.appendChild(panel)
            panel.name = "Time options"
            panel.layoutMode = "HORIZONTAL"
            panel.primaryAxisSizingMode = panel.counterAxisSizingMode = "AUTO"
            panel.paddingTop = panel.paddingBottom = panel.paddingLeft = panel.paddingRight = 6
            panel.itemSpacing = 4
            panel.fills = [paint("surface")]
            panel.strokes = [paint("border-200")]
            panel.setBoundVariable("cornerRadius", vars.get("input-radius")!)
            for (const [columnIndex, values] of [
              ["07", "08", "09", "10", "11"],
              ["00", "15", "30", "45"]
            ].entries()) {
              const column = figma.createFrame()
              panel.appendChild(column)
              column.name = columnIndex === 0 ? "Hours" : "Minutes"
              column.layoutMode = "VERTICAL"
              column.counterAxisSizingMode = "AUTO"
              column.itemSpacing = 2
              column.fills = []
              for (const value of values) {
                const selected = value === (columnIndex === 0 ? "09" : "30")
                const option = figma.createFrame()
                column.appendChild(option)
                option.name = value
                option.layoutMode = "HORIZONTAL"
                option.resize(66, 30)
                option.primaryAxisAlignItems = option.counterAxisAlignItems = "CENTER"
                option.fills = selected ? [paint("primary")] : []
                option.setBoundVariable("cornerRadius", vars.get("radius-xs")!)
                await label(option, value, selected ? "primary-on" : "fg", body, 13)
              }
            }
          } else if (open && calendar) {
            const instance = calendar.createInstance()
            node.appendChild(instance)
            instance.name = "Calendar popup"
            instance.isExposedInstance = true
          }
          node.x = open ? nodes[0].width + 32 : 0
          nodes.push(node)
        }
        const set = figma.combineAsVariants(nodes, root)
        set.name = kind
        for (const [index, trigger] of triggers.entries()) {
          await trigger.setReactionsAsync([
            {
              trigger: { type: "ON_CLICK" },
              actions: [
                {
                  type: "NODE",
                  destinationId: nodes[1 - index].id,
                  navigation: "CHANGE_TO",
                  transition: null,
                  preserveScrollPosition: false
                }
              ]
            }
          ])
        }
        masters.set(kind, nodes[0])
        panels.push({
          heading: await label(root, kind, "fg", heading, 22),
          content: set,
          width: set.width,
          height: set.height
        })
      }
    }
    if (plan) {
      for (const kind of ["MonthPicker", "MonthRangePicker", "YearPicker", "YearRangePicker"]) {
        if (!include(kind)) continue
        const month = kind.startsWith("Month")
        const range = kind.includes("Range")
        const values = month
          ? ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
          : Array.from({ length: 12 }, (_, index) => String(2020 + index))
        const first = month ? 4 : 5
        const last = range ? first + 3 : first
        const selection =
          values[first] + (range ? " – " + values[last] : "") + (month ? " 2026" : "")
        const nodes: ComponentNode[] = []
        const triggers: FrameNode[] = []
        for (const open of [false, true]) {
          const node = figma.createComponent()
          root.appendChild(node)
          node.name = open ? "State=Open" : "State=Closed"
          node.layoutMode = "VERTICAL"
          node.counterAxisSizingMode = "AUTO"
          node.itemSpacing = 6
          node.fills = []
          const trigger = figma.createFrame()
          node.appendChild(trigger)
          triggers.push(trigger)
          trigger.name = "Period trigger"
          trigger.layoutMode = "HORIZONTAL"
          trigger.primaryAxisSizingMode = trigger.counterAxisSizingMode = "AUTO"
          trigger.counterAxisAlignItems = "CENTER"
          trigger.paddingTop = trigger.paddingBottom = 8
          trigger.paddingLeft = trigger.paddingRight = 12
          trigger.itemSpacing = 8
          trigger.fills = [paint("surface")]
          trigger.strokes = [paint(open ? "primary" : "border-200")]
          trigger.setBoundVariable("cornerRadius", vars.get("input-radius")!)
          await label(trigger, selection, "fg", body, 13)
          placeIcon(trigger, "ChevronDown", "fg-500", 16)
          if (open) {
            const popup = figma.createFrame()
            node.appendChild(popup)
            popup.name = "Period grid"
            popup.layoutMode = "VERTICAL"
            popup.counterAxisSizingMode = "AUTO"
            popup.paddingTop = popup.paddingBottom = popup.paddingLeft = popup.paddingRight = 8
            popup.itemSpacing = 4
            popup.strokes = [paint("border-200")]
            popup.fills = [paint("surface")]
            popup.setBoundVariable(
              "cornerRadius",
              (vars.get("dropdown-radius") ?? vars.get("input-radius"))!
            )
            const navigation = figma.createFrame()
            popup.appendChild(navigation)
            navigation.name = "Period navigation"
            navigation.layoutMode = "HORIZONTAL"
            navigation.layoutSizingHorizontal = "FILL"
            navigation.counterAxisSizingMode = "AUTO"
            navigation.primaryAxisAlignItems = "SPACE_BETWEEN"
            navigation.counterAxisAlignItems = "CENTER"
            navigation.fills = []
            placeIcon(navigation, "ChevronLeft", "fg-500", 16)
            await label(navigation, month ? "2026" : "2020–2031", "fg", heading)
            placeIcon(navigation, "ChevronRight", "fg-500", 16)
            for (let start = 0; start < values.length; start += 3) {
              const row = figma.createFrame()
              popup.appendChild(row)
              row.name = "Periods"
              row.layoutMode = "HORIZONTAL"
              row.primaryAxisSizingMode = row.counterAxisSizingMode = "AUTO"
              row.itemSpacing = 4
              row.fills = []
              for (const [offset, value] of values.slice(start, start + 3).entries()) {
                const index = start + offset
                const selected = index === first || index === last
                const item = figma.createFrame()
                row.appendChild(item)
                item.name = value
                item.layoutMode = "HORIZONTAL"
                item.resize(60, 30)
                item.primaryAxisAlignItems = item.counterAxisAlignItems = "CENTER"
                item.setBoundVariable("cornerRadius", vars.get("radius-xs")!)
                item.fills = selected
                  ? [paint("primary")]
                  : index > first && index < last
                    ? [paint("primary-light")]
                    : []
                await label(item, value, selected ? "primary-on" : "fg", body, 13)
              }
            }
          }
          node.x = open ? nodes[0].width + 28 : 0
          nodes.push(node)
        }
        const set = figma.combineAsVariants(nodes, root)
        set.name = kind
        for (const [index, trigger] of triggers.entries()) {
          await trigger.setReactionsAsync([
            {
              trigger: { type: "ON_CLICK" },
              actions: [
                {
                  type: "NODE",
                  destinationId: nodes[1 - index].id,
                  navigation: "CHANGE_TO",
                  transition: null,
                  preserveScrollPosition: false
                }
              ]
            }
          ])
        }
        masters.set(kind, nodes[0])
        panels.push({
          heading: await label(root, kind, "fg", heading, 22),
          content: set,
          width: set.width,
          height: set.height
        })
      }
    }
    if (plan && include("Rating")) {
      const nodes: ComponentNode[] = []
      const variants: { node: ComponentNode; value: number; size: string; stars: StarNode[] }[] = []
      for (const [index, [size, pixels]] of [
        ["sm", 14],
        ["md", 18],
        ["lg", 22]
      ].entries()) {
        if (!plan.sizes.includes(String(size))) continue
        for (let value = 0; value <= 5; value++) {
          const node = figma.createComponent()
          root.appendChild(node)
          node.name = "Size=" + size + ", Value=" + value
          node.layoutMode = "HORIZONTAL"
          node.primaryAxisSizingMode = node.counterAxisSizingMode = "AUTO"
          node.itemSpacing = 8
          node.fills = []
          const stars: StarNode[] = []
          for (let number = 1; number <= 5; number++) {
            const star = figma.createStar()
            node.appendChild(star)
            star.name = "Rate " + number
            star.pointCount = 5
            star.innerRadius = 0.45
            star.resize(Number(pixels), Number(pixels))
            star.fills = number <= value ? [paint("warning")] : []
            star.strokes = [paint(number <= value ? "warning" : "fg-500")]
            star.strokeWeight = 1
            stars.push(star)
          }
          node.x = value * 156
          node.y = index * 60
          nodes.push(node)
          variants.push({ node, value, size: String(size), stars })
        }
      }
      if (nodes.length) {
        const set = figma.combineAsVariants(nodes, root)
        set.name = "Rating"
        for (const variant of variants) {
          for (const [index, star] of variant.stars.entries()) {
            const target = variants.find((v) => v.size === variant.size && v.value === index + 1)
            if (!target || target.value === variant.value) continue
            await star.setReactionsAsync([
              {
                trigger: { type: "ON_CLICK" },
                actions: [
                  {
                    type: "NODE",
                    destinationId: target.node.id,
                    navigation: "CHANGE_TO",
                    transition: null,
                    preserveScrollPosition: false
                  }
                ]
              }
            ])
          }
        }
        masters.set(set.name, nodes[0])
        panels.push({
          heading: await label(root, set.name, "fg", heading, 22),
          content: set,
          width: set.width,
          height: set.height
        })
      }
    }
    if (plan && include("PinInput")) {
      const variants: ComponentNode[] = []
      const labels: TextNode[][] = []
      for (const count of [4, 6]) {
        for (const state of ["Empty", "Focus", "Filled", "Error", "Disabled"]) {
          const node = figma.createComponent()
          root.appendChild(node)
          node.name = "Length=" + count + ", State=" + state
          node.layoutMode = "HORIZONTAL"
          node.primaryAxisSizingMode = node.counterAxisSizingMode = "AUTO"
          node.itemSpacing = 8
          node.fills = []
          node.opacity = state === "Disabled" ? 0.5 : 1
          const digits: TextNode[] = []
          for (let index = 0; index < count; index++) {
            const cell = figma.createFrame()
            node.appendChild(cell)
            cell.name = "Digit " + (index + 1)
            cell.layoutMode = "HORIZONTAL"
            cell.resize(44, 44)
            cell.primaryAxisAlignItems = cell.counterAxisAlignItems = "CENTER"
            cell.fills = [paint("surface")]
            const focus = state === "Focus" && index === 2
            cell.strokes = [paint(focus ? "primary" : state === "Error" ? "danger" : "border-200")]
            cell.strokeWeight = focus ? 2 : 1
            cell.strokeAlign = "INSIDE"
            cell.setBoundVariable("cornerRadius", vars.get("input-radius")!)
            const filled =
              state === "Filled" || state === "Error" || (state === "Focus" && index < 2)
            const digit = await label(cell, filled ? String(index + 1) : " ", "fg", button, 20)
            if (state === "Filled") digits.push(digit)
          }
          node.x = (variants.length % 5) * 330
          node.y = count === 4 ? 0 : 72
          variants.push(node)
          if (state === "Filled") labels.push(digits)
        }
      }
      const set = figma.combineAsVariants(variants, root)
      set.name = "PinInput"
      for (let index = 0; index < 6; index++) {
        const property = set.addComponentProperty("Digit " + (index + 1), "TEXT", String(index + 1))
        for (const row of labels) {
          if (row[index]) row[index].componentPropertyReferences = { characters: property }
        }
      }
      masters.set(set.name, variants[0])
      panels.push({
        heading: await label(root, set.name, "fg", heading, 22),
        content: set,
        width: set.width,
        height: set.height
      })
    }
    if (plan && include("TagGroup")) {
      const node = figma.createComponent()
      root.appendChild(node)
      node.name = "TagGroup"
      node.layoutMode = "HORIZONTAL"
      node.counterAxisSizingMode = "AUTO"
      node.resize(300, 40)
      node.primaryAxisSizingMode = "FIXED"
      node.layoutWrap = "WRAP"
      node.counterAxisSizingMode = "AUTO"
      node.itemSpacing = node.counterAxisSpacing = 8
      node.fills = []
      for (const [index, value] of ["Design", "Research", "In progress"].entries()) {
        const chip = figma.createFrame()
        node.appendChild(chip)
        chip.name = value
        chip.layoutMode = "HORIZONTAL"
        chip.primaryAxisSizingMode = "AUTO"
        chip.counterAxisSizingMode = "FIXED"
        chip.counterAxisAlignItems = "CENTER"
        chip.itemSpacing = 4
        chip.setBoundVariable("height", vars.get("control-h-sm")!)
        chip.setBoundVariable("paddingLeft", vars.get("control-px-sm")!)
        chip.setBoundVariable("cornerRadius", vars.get("input-radius")!)
        chip.fills = [paint("surface-100")]
        const title = await label(chip, value, "fg")
        const remove = figma.createFrame()
        chip.appendChild(remove)
        remove.name = "Remove"
        remove.fills = []
        remove.layoutMode = "HORIZONTAL"
        remove.primaryAxisAlignItems = remove.counterAxisAlignItems = "CENTER"
        const size = k.numbers["control-h-sm"]
        remove.resize(size, size)
        placeIcon(remove, "X", "fg-700", 12)
        title.componentPropertyReferences = {
          characters: node.addComponentProperty("Tag " + (index + 1), "TEXT", value)
        }
        chip.componentPropertyReferences = {
          visible: node.addComponentProperty("Show tag " + (index + 1), "BOOLEAN", true)
        }
      }
      masters.set("TagGroup", node)
      panels.push({
        heading: await label(root, "TagGroup", "fg", heading, 22),
        content: node,
        width: node.width,
        height: node.height
      })
    }
    if (plan) {
      for (const kind of ["RadioGroup", "CheckboxGroup"]) {
        const radio = kind === "RadioGroup"
        const option = masters.get(radio ? "RadioOption" : "Checkbox")
        if (!include(kind) || !option) continue
        const node = figma.createComponent()
        root.appendChild(node)
        node.name = kind
        node.layoutMode = "VERTICAL"
        node.counterAxisSizingMode = "AUTO"
        node.itemSpacing = radio ? 10 : 8
        node.fills = []
        if (!radio) {
          const caption = await label(node, "Notifications", "fg", heading)
          caption.componentPropertyReferences = {
            characters: node.addComponentProperty("Label", "TEXT", caption.characters)
          }
        }
        const names = radio
          ? ["Standard delivery", "Express delivery", "Pickup"]
          : ["Email", "Push notifications", "SMS"]
        const set = option.parent?.type === "COMPONENT_SET" ? option.parent : undefined
        const chosen = set?.children.find(
          (child) =>
            child.type === "COMPONENT" &&
            child.variantProperties?.State === "Default" &&
            child.variantProperties.Value === (radio ? "Selected" : "Checked")
        )
        for (const [index, name] of names.entries()) {
          const instance = (
            index === 0 && chosen?.type === "COMPONENT" ? chosen : option
          ).createInstance()
          node.appendChild(instance)
          instance.name = name
          const property = Object.keys(instance.componentProperties).find((key) =>
            key.startsWith("Label#")
          )
          if (property) instance.setProperties({ [property]: name })
          instance.isExposedInstance = true
        }
        masters.set(kind, node)
        panels.push({
          heading: await label(root, kind, "fg", heading, 22),
          content: node,
          width: node.width,
          height: node.height
        })
      }
    }
    if (plan) {
      for (const kind of ["DateRangeField", "TimeRangeField"]) {
        const field = masters.get(kind === "DateRangeField" ? "DateField" : "TimeField")
        if (!include(kind) || !field) continue
        const date = kind === "DateRangeField"
        const node = figma.createComponent()
        root.appendChild(node)
        node.name = kind
        node.layoutMode = "VERTICAL"
        node.counterAxisSizingMode = "FIXED"
        node.resize(448, 100)
        node.minWidth = 224
        node.itemSpacing = 8
        node.fills = []
        const title = await label(node, date ? "Date range" : "Time range", "fg", heading)
        title.componentPropertyReferences = {
          characters: node.addComponentProperty("Label", "TEXT", title.characters)
        }
        const row = figma.createFrame()
        node.appendChild(row)
        row.name = "Range"
        row.fills = []
        row.layoutMode = "HORIZONTAL"
        row.layoutSizingHorizontal = "FILL"
        row.counterAxisSizingMode = "AUTO"
        row.layoutWrap = "WRAP"
        row.itemSpacing = row.counterAxisSpacing = 8
        const values = date ? ["08 / 12 / 2026", "08 / 19 / 2026"] : ["09 : 30", "17 : 00"]
        for (const [index, value] of values.entries()) {
          const group = figma.createFrame()
          row.appendChild(group)
          group.name = index === 0 ? "Start" : "End"
          group.fills = []
          group.layoutMode = "VERTICAL"
          group.counterAxisSizingMode = "AUTO"
          group.itemSpacing = 4
          await label(group, group.name, "fg-500", body, 12)
          const instance = field.createInstance()
          group.appendChild(instance)
          instance.name = group.name + " field"
          const property = Object.keys(instance.componentProperties).find((key) =>
            key.startsWith("Label#")
          )
          if (property) instance.setProperties({ [property]: value })
          instance.isExposedInstance = true
        }
        masters.set(kind, node)
        panels.push({
          heading: await label(root, kind, "fg", heading, 22),
          content: node,
          width: node.width,
          height: node.height
        })
      }
    }
    if (plan) {
      for (const kind of ["Avatar", "Dialog", "AvatarDialog"]) {
        if (!include(kind)) continue
        const node = figma.createComponent()
        root.appendChild(node)
        masters.set(kind, node)
        node.name = kind
        node.fills = []
        node.clipsContent = false
        const stack = (target: FrameNode | ComponentNode, horizontal = false) => {
          target.layoutMode = horizontal ? "HORIZONTAL" : "VERTICAL"
          target.primaryAxisSizingMode = "AUTO"
          target.counterAxisSizingMode = "AUTO"
          target.counterAxisAlignItems = "CENTER"
          target.itemSpacing = 16
          target.fills = []
        }
        const editable = async (
          parent: ComponentNode | FrameNode,
          key: string,
          value: string,
          face = body,
          size = 14,
          ink = "fg"
        ) => {
          const text = await label(parent, value, ink, face, size)
          text.name = key
          text.componentPropertyReferences = {
            characters: node.addComponentProperty(key, "TEXT", value)
          }
          return text
        }
        stack(node)
        if (kind === "Avatar") {
          node.resize(44, 44)
          node.primaryAxisSizingMode = "FIXED"
          node.counterAxisSizingMode = "FIXED"
          node.primaryAxisAlignItems = "CENTER"
          node.cornerRadius = 9999
          node.fills = [paint("primary-light")]
          await editable(node, "Initials", "MR", button, 14, "primary-ink")
        } else if (kind === "Dialog") {
          node.fills = [paint("surface")]
          node.setBoundVariable("cornerRadius", vars.get("card-radius")!)
          node.paddingLeft = node.paddingRight = node.paddingTop = node.paddingBottom = 24
          node.counterAxisSizingMode = "FIXED"
          node.resize(400, 100)
          node.primaryAxisSizingMode = "AUTO"
          const header = figma.createFrame()
          node.appendChild(header)
          stack(header, true)
          header.layoutSizingHorizontal = "FILL"
          const title = await editable(header, "Title", "Dialog", heading, 18)
          title.layoutGrow = 1
          placeIcon(header, "X", "fg-500", 16)
          if (include("AvatarDialog")) {
            const avatar = masters.get("Avatar")!.createInstance()
            node.appendChild(avatar)
            avatar.visible = false
            avatar.componentPropertyReferences = {
              visible: node.addComponentProperty("Show avatar", "BOOLEAN", false)
            }
          }
          const description = await editable(
            node,
            "Description",
            "Add your content here.",
            body,
            14,
            "fg-500"
          )
          description.layoutSizingHorizontal = "FILL"
          description.textAutoResize = "HEIGHT"
          description.textAlignHorizontal = "CENTER"
          if (include("AvatarDialog")) {
            const footer = figma.createFrame()
            node.appendChild(footer)
            stack(footer, true)
            footer.layoutSizingHorizontal = "FILL"
            footer.layoutWrap = "WRAP"
            footer.counterAxisSpacing = 12
            footer.primaryAxisAlignItems = "MAX"
            await editable(footer, "Cancel", "Close", body, 14, "primary-ink")
            const action = masters.get("Button")!.createInstance()
            footer.appendChild(action)
            const key = Object.keys(action.componentProperties).find((k) => k.startsWith("Label#"))!
            action.setProperties({ [key]: "Continue" })
            action.isExposedInstance = true
          }
        } else {
          const dialog = masters.get("Dialog")!.createInstance()
          node.appendChild(dialog)
          for (const key of Object.keys(dialog.componentProperties)) {
            const field = key.split("#")[0]
            if (field === "Title") dialog.setProperties({ [key]: "Profile image" })
            if (field === "Show avatar") dialog.setProperties({ [key]: true })
            if (field === "Description")
              dialog.setProperties({ [key]: "Mira Reyes · Designer\nChoose an image" })
          }
          const upload = dialog.findOne(
            (n) => n.type === "INSTANCE" && n.name === "Button"
          ) as InstanceNode | null
          if (upload) {
            const key = Object.keys(upload.componentProperties).find((k) => k.startsWith("Label#"))
            if (key) upload.setProperties({ [key]: "Upload" })
          }
          dialog.isExposedInstance = true
          node.counterAxisSizingMode = "FIXED"
          node.resize(400, node.height)
          dialog.layoutSizingHorizontal = "FILL"
        }
        panels.push({
          heading: await label(root, kind, "fg", heading, 22),
          content: node,
          width: node.width,
          height: node.height
        })
      }
    }
    if (plan) {
      const dialogs: Record<
        string,
        {
          title: string
          description: string
          actions: string[]
          input?: string
          options?: string[]
        }
      > = {
        Modal: {
          title: "Project settings",
          description: "Manage the settings for this project.",
          actions: ["Cancel", "Save changes"]
        },
        ActionSheet: {
          title: "Select a team",
          description: "",
          actions: ["Cancel"],
          options: ["Design", "Engineering", "Product"]
        },
        OptionPickerDialog: {
          title: "Choose a team",
          description: "Select a team to continue.",
          actions: ["Cancel"],
          options: ["Design", "Engineering", "Product"]
        },
        ConfirmDialog: {
          title: "Delete project?",
          description: "This action cannot be undone.",
          actions: ["Cancel", "Delete"]
        },
        UnsavedChangesDialog: {
          title: "Unsaved changes",
          description: "Save your changes before leaving this page?",
          actions: ["Cancel", "Discard", "Save"]
        },
        PromptDialog: {
          title: "Rename project",
          description: "Choose a name your team will recognize.",
          actions: ["Cancel", "Rename"],
          input: "Design system"
        }
      }
      const actionMaster = masters.get("Button")
      for (const [kind, data] of Object.entries(dialogs)) {
        if (!include(kind) || !actionMaster) continue
        const node = figma.createComponent()
        root.appendChild(node)
        node.name = kind
        node.layoutMode = "VERTICAL"
        node.resize(420, 100)
        node.counterAxisSizingMode = "FIXED"
        node.primaryAxisSizingMode = "AUTO"
        node.itemSpacing = 16
        node.paddingLeft = node.paddingRight = node.paddingTop = node.paddingBottom = 24
        node.fills = [paint("surface")]
        node.strokes = [paint("border-200")]
        node.setBoundVariable("cornerRadius", vars.get("card-radius")!)
        const shadow = effects.get("card-shadow")
        if (shadow) await node.setEffectStyleIdAsync(shadow.id)
        for (const [name, value] of [
          ["Title", data.title],
          ["Description", data.description]
        ]) {
          if (!value) continue
          const headline = name === "Title"
          const text = await label(
            node,
            value,
            headline ? "fg" : "fg-500",
            headline ? heading : body,
            headline ? 20 : 14
          )
          text.layoutSizingHorizontal = "FILL"
          text.textAutoResize = "HEIGHT"
          text.componentPropertyReferences = {
            characters: node.addComponentProperty(name, "TEXT", value)
          }
        }
        if (data.input) {
          const input = masters.get("Input")?.createInstance()
          if (input) {
            node.appendChild(input)
            input.layoutSizingHorizontal = "FILL"
            const field = Object.keys(input.componentProperties).find((key) =>
              key.startsWith("Label#")
            )
            if (field) input.setProperties({ [field]: data.input })
            input.isExposedInstance = true
          }
        }
        if (data.options) {
          const options = figma.createFrame()
          node.appendChild(options)
          options.name = "Options"
          options.layoutMode = "VERTICAL"
          options.layoutSizingHorizontal = "FILL"
          options.primaryAxisSizingMode = "AUTO"
          options.itemSpacing = 4
          options.fills = []
          for (const [index, value] of data.options.entries()) {
            const item = figma.createFrame()
            options.appendChild(item)
            item.name = value
            item.layoutMode = "HORIZONTAL"
            item.layoutSizingHorizontal = "FILL"
            item.counterAxisSizingMode = "AUTO"
            item.counterAxisAlignItems = "CENTER"
            item.paddingTop = item.paddingBottom = 10
            item.paddingLeft = item.paddingRight = 12
            item.itemSpacing = 12
            item.fills = index === 0 ? [paint("surface-100")] : []
            item.setBoundVariable("cornerRadius", vars.get("radius-sm")!)
            const text = await label(item, value, "fg", body)
            text.layoutGrow = 1
            text.componentPropertyReferences = {
              characters: node.addComponentProperty("Option " + (index + 1), "TEXT", value)
            }
            if (index === 0) placeIcon(item, "Check", "primary-ink", 14)
          }
        }
        const footer = figma.createFrame()
        node.appendChild(footer)
        footer.name = "Actions"
        footer.layoutMode = "HORIZONTAL"
        footer.layoutSizingHorizontal = "FILL"
        footer.layoutWrap = "WRAP"
        footer.counterAxisSizingMode = "AUTO"
        footer.primaryAxisAlignItems = "MAX"
        footer.itemSpacing = footer.counterAxisSpacing = 8
        footer.fills = []
        const set = actionMaster.parent?.type === "COMPONENT_SET" ? actionMaster.parent : undefined
        for (const [index, action] of data.actions.entries()) {
          const variant =
            action !== "Cancel" && index === data.actions.length - 1 ? "Solid" : "Outline"
          const match = set?.children.find(
            (child) =>
              child.type === "COMPONENT" &&
              child.variantProperties?.State === "Default" &&
              child.variantProperties.Size === "md" &&
              child.variantProperties.Variant === variant
          )
          const instance = (match?.type === "COMPONENT" ? match : actionMaster).createInstance()
          footer.appendChild(instance)
          instance.name = action
          const field = Object.keys(instance.componentProperties).find((key) =>
            key.startsWith("Label#")
          )
          if (field) instance.setProperties({ [field]: action })
          instance.isExposedInstance = true
        }
        masters.set(kind, node)
        panels.push({
          heading: await label(root, kind, "fg", heading, 22),
          content: node,
          width: node.width,
          height: node.height
        })
      }
    }
    if (plan) {
      const parts = ["DrawerHeader", "DrawerBody", "DrawerActions"]
      for (const kind of [...parts, "Drawer"]) {
        if (!include(kind)) continue
        const node = figma.createComponent()
        root.appendChild(node)
        node.name = kind
        node.layoutMode = kind === "DrawerActions" ? "HORIZONTAL" : "VERTICAL"
        node.resize(360, 100)
        node.primaryAxisSizingMode = kind === "DrawerActions" ? "FIXED" : "AUTO"
        node.counterAxisSizingMode = kind === "DrawerActions" ? "AUTO" : "FIXED"
        node.fills = kind === "Drawer" ? [paint("surface")] : []
        node.itemSpacing = 8
        if (kind === "Drawer") {
          node.setBoundVariable("cornerRadius", vars.get("card-radius")!)
          node.strokes = [paint("border-200")]
          const shadow = effects.get("card-shadow")
          if (shadow) await node.setEffectStyleIdAsync(shadow.id)
          for (const part of parts) {
            const instance = masters.get(part)?.createInstance()
            if (!instance) continue
            node.appendChild(instance)
            instance.name = part
            instance.layoutSizingHorizontal = "FILL"
            instance.isExposedInstance = true
          }
        } else {
          node.paddingTop = node.paddingBottom = 16
          node.paddingLeft = node.paddingRight = 20
          const editable = async (name: string, value: string, ink: string, size: number) => {
            const text = await label(node, value, ink, name === "Title" ? heading : body, size)
            text.layoutSizingHorizontal = "FILL"
            text.textAutoResize = "HEIGHT"
            text.componentPropertyReferences = {
              characters: node.addComponentProperty(name, "TEXT", value)
            }
          }
          if (kind === "DrawerHeader") {
            await editable("Title", "Project settings", "fg", 20)
            await editable("Description", "Manage your project preferences", "fg-500", 14)
            const line = figma.createRectangle()
            node.appendChild(line)
            line.name = "Separator"
            line.resize(1, 1)
            line.layoutSizingHorizontal = "FILL"
            line.fills = [paint("border-200")]
          } else if (kind === "DrawerBody") {
            node.minHeight = 180
            await editable("Content", "Customize how your team works with this project.", "fg", 14)
          } else {
            node.layoutWrap = "WRAP"
            node.primaryAxisAlignItems = "MAX"
            const button = masters.get("Button")
            for (const title of ["Cancel", "Save changes"]) {
              if (!button) continue
              const set = button.parent?.type === "COMPONENT_SET" ? button.parent : undefined
              const variant = title === "Cancel" ? "Outline" : "Solid"
              const match = set?.children.find(
                (child) =>
                  child.type === "COMPONENT" &&
                  child.variantProperties?.State === "Default" &&
                  child.variantProperties.Size === "md" &&
                  child.variantProperties.Variant === variant
              )
              const instance = (match?.type === "COMPONENT" ? match : button).createInstance()
              node.appendChild(instance)
              instance.name = title
              const property = Object.keys(instance.componentProperties).find((key) =>
                key.startsWith("Label#")
              )
              if (property) instance.setProperties({ [property]: title })
              instance.isExposedInstance = true
            }
          }
        }
        masters.set(kind, node)
        panels.push({
          heading: await label(root, kind, "fg", heading, 22),
          content: node,
          width: node.width,
          height: node.height
        })
      }
    }
    if (plan && include("CommandPalette")) {
      const node = figma.createComponent()
      root.appendChild(node)
      node.name = "CommandPalette"
      node.layoutMode = "VERTICAL"
      node.resize(448, 100)
      node.counterAxisSizingMode = "FIXED"
      node.primaryAxisSizingMode = "AUTO"
      node.paddingTop = node.paddingBottom = node.paddingLeft = node.paddingRight = 12
      node.itemSpacing = 6
      node.fills = [paint("surface")]
      node.strokes = [paint("border-200")]
      node.setBoundVariable("cornerRadius", vars.get("card-radius")!)
      const row = (name: string, active = false) => {
        const frame = figma.createFrame()
        node.appendChild(frame)
        frame.name = name
        frame.layoutMode = "HORIZONTAL"
        frame.layoutSizingHorizontal = "FILL"
        frame.counterAxisSizingMode = "AUTO"
        frame.counterAxisAlignItems = "CENTER"
        frame.paddingTop = frame.paddingBottom = 8
        frame.paddingLeft = frame.paddingRight = 10
        frame.itemSpacing = 10
        frame.fills = active ? [paint("surface-100")] : []
        frame.setBoundVariable("cornerRadius", vars.get("input-radius")!)
        return frame
      }
      const search = row("Search", true)
      search.strokes = [paint("border-200")]
      placeIcon(search, "Search", "fg-500", 16)
      const query = await label(search, "Search commands…", "fg-500")
      query.layoutGrow = 1
      query.componentPropertyReferences = {
        characters: node.addComponentProperty("Search text", "TEXT", query.characters)
      }
      await label(search, "Esc", "fg-500", body, 12)
      for (const [group, commands] of Object.entries({
        Navigation: [
          ["Open projects", "G P"],
          ["Open settings", "G S"]
        ],
        Actions: [
          ["Create project", "N"],
          ["Switch theme", "T"]
        ]
      })) {
        await label(row(group), group, "fg-500", heading, 12)
        for (const [index, [name, shortcut]] of commands.entries()) {
          const command = row(name, group === "Navigation" && index === 0)
          const title = await label(command, name, "fg")
          title.layoutGrow = 1
          title.componentPropertyReferences = {
            characters: node.addComponentProperty(name, "TEXT", name)
          }
          await label(command, shortcut, "fg-500", body, 12)
        }
      }
      await label(
        row("Keyboard help"),
        "↑ ↓ Navigate     ↵ Select     Esc Close",
        "fg-500",
        body,
        12
      )
      masters.set(node.name, node)
      panels.push({
        heading: await label(root, node.name, "fg", heading, 22),
        content: node,
        width: node.width,
        height: node.height
      })
    }
    if (plan && include("CommandPaletteTrigger")) {
      const node = figma.createComponent()
      root.appendChild(node)
      node.name = "CommandPaletteTrigger"
      node.layoutMode = "HORIZONTAL"
      node.primaryAxisSizingMode = node.counterAxisSizingMode = "AUTO"
      node.counterAxisAlignItems = "CENTER"
      node.paddingTop = node.paddingBottom = 8
      node.paddingLeft = node.paddingRight = 12
      node.itemSpacing = 8
      node.fills = [paint("surface")]
      node.strokes = [paint("border-200")]
      node.setBoundVariable("cornerRadius", vars.get("button-radius")!)
      placeIcon(node, "Search", "fg-500", 16)
      const title = await label(node, "Search commands", "fg")
      title.componentPropertyReferences = {
        characters: node.addComponentProperty("Label", "TEXT", title.characters)
      }
      const shortcut = masters.get("Kbd")?.createInstance()
      if (shortcut) {
        node.appendChild(shortcut)
        const property = Object.keys(shortcut.componentProperties).find((key) =>
          key.startsWith("Label#")
        )
        if (property) shortcut.setProperties({ [property]: "Ctrl K" })
        shortcut.isExposedInstance = true
      }
      masters.set(node.name, node)
      panels.push({
        heading: await label(root, node.name, "fg", heading, 22),
        content: node,
        width: node.width,
        height: node.height
      })
    }
    if (plan) {
      const tableParts = [
        "TableCell",
        "TableHead",
        "TableRow",
        "TableHeader",
        "TableBody",
        "Table",
        "DataTable"
      ]
      for (const kind of tableParts) {
        if (!include(kind)) continue
        const node = figma.createComponent()
        root.appendChild(node)
        node.name = kind
        node.fills = []
        const cell = kind === "TableCell" || kind === "TableHead"
        const horizontal = cell || kind === "TableRow" || kind === "TableHeader"
        node.layoutMode = horizontal ? "HORIZONTAL" : "VERTICAL"
        node.primaryAxisSizingMode = node.counterAxisSizingMode = "AUTO"
        node.counterAxisAlignItems = horizontal ? "CENTER" : "MIN"
        const overrides = (instance: InstanceNode, values: string[]) => {
          const properties = Object.keys(instance.componentProperties).filter(
            (key) => key.startsWith("Value") || key.startsWith("Column ")
          )
          for (const [index, property] of properties.entries()) {
            if (values[index]) instance.setProperties({ [property]: values[index] })
          }
        }
        const append = (name: string, values: string[] = []) => {
          const master = masters.get(name)
          if (!master) return
          const instance = master.createInstance()
          node.appendChild(instance)
          instance.isExposedInstance = true
          overrides(instance, values)
          return instance
        }
        if (cell) {
          const head = kind === "TableHead"
          node.resize(144, 40)
          node.primaryAxisSizingMode = "FIXED"
          node.counterAxisSizingMode = "FIXED"
          node.paddingLeft = node.paddingRight = 12
          node.fills = head ? [paint("surface-100")] : []
          const text = await label(
            node,
            head ? "Column" : "Cell value",
            head ? "fg-500" : "fg",
            head ? button : body,
            13
          )
          text.layoutGrow = 1
          text.componentPropertyReferences = {
            characters: node.addComponentProperty("Value", "TEXT", text.characters)
          }
        } else if (kind === "TableRow" || kind === "TableHeader") {
          const header = kind === "TableHeader"
          const columns = header
            ? ["Project", "Team", "Status"]
            : ["Design system", "Design", "Active"]
          for (const [index, value] of columns.entries()) {
            const instance = append(header ? "TableHead" : "TableCell", [value])
            if (!instance) continue
            instance.name = "Column " + (index + 1)
          }
          node.strokes = [paint("border-200")]
          node.strokeTopWeight = node.strokeLeftWeight = node.strokeRightWeight = 0
          node.strokeBottomWeight = 1
        } else if (kind === "TableBody") {
          const values = [
            ["Design system", "Design", "Active"],
            ["Release notes", "Product", "Draft"],
            ["Documentation", "Engineering", "Review"]
          ]
          for (const [index, row] of values.entries()) {
            const master = masters.get("TableRow")
            if (!master) continue
            const instance = master.createInstance()
            node.appendChild(instance)
            instance.name = "Row " + (index + 1)
            instance.isExposedInstance = true
            for (const [column, child] of instance.children.entries()) {
              if (child.type === "INSTANCE") overrides(child, [row[column]])
            }
          }
        } else if (kind === "Table") {
          node.fills = [paint("surface")]
          node.strokes = [paint("border-200")]
          node.setBoundVariable("cornerRadius", vars.get("card-radius")!)
          node.clipsContent = true
          append("TableHeader")
          append("TableBody")
        } else {
          const caption = await label(node, "Projects", "fg", heading, 18)
          caption.componentPropertyReferences = {
            characters: node.addComponentProperty("Title", "TEXT", caption.characters)
          }
          node.itemSpacing = 12
          append("Table")
          await label(node, "3 projects", "fg-500", body, 12)
        }
        masters.set(kind, node)
        panels.push({
          heading: await label(root, kind, "fg", heading, 22),
          content: node,
          width: node.width,
          height: node.height
        })
      }
    }
    if (plan) {
      const charts = [
        "ChartCanvas",
        "BarChart",
        "LineChart",
        "AreaChart",
        "DonutChart",
        "Sparkline",
        "RadarChart",
        "HeatmapChart",
        "GaugeChart",
        "FunnelChart"
      ]
      for (const kind of charts) {
        if (!include(kind)) continue
        const spark = kind === "Sparkline"
        const node = figma.createComponent()
        root.appendChild(node)
        node.name = kind
        node.layoutMode = "VERTICAL"
        node.counterAxisSizingMode = "AUTO"
        node.itemSpacing = 10
        node.fills = []
        if (!spark) {
          const topRow = figma.createFrame()
          node.appendChild(topRow)
          topRow.name = "Header"
          topRow.layoutMode = "HORIZONTAL"
          topRow.layoutSizingHorizontal = "FILL"
          topRow.counterAxisSizingMode = "AUTO"
          topRow.primaryAxisAlignItems = "SPACE_BETWEEN"
          topRow.counterAxisAlignItems = "CENTER"
          topRow.itemSpacing = 12
          topRow.fills = []

          const legend = figma.createFrame()
          topRow.appendChild(legend)
          legend.name = "Legend"
          legend.layoutMode = "HORIZONTAL"
          legend.primaryAxisSizingMode = legend.counterAxisSizingMode = "AUTO"
          legend.counterAxisAlignItems = "CENTER"
          legend.itemSpacing = 12
          legend.fills = []
          const legendItems: readonly [string, string][] =
            kind === "DonutChart"
              ? [
                  ["Desktop", "primary"],
                  ["Mobile", "secondary"],
                  ["Tablet", "success"]
                ]
              : [
                  ["Desktop", "primary"],
                  ["Mobile", "secondary"]
                ]
          for (const [text, tone] of legendItems) {
            const entry = figma.createFrame()
            legend.appendChild(entry)
            entry.name = text
            entry.layoutMode = "HORIZONTAL"
            entry.primaryAxisSizingMode = entry.counterAxisSizingMode = "AUTO"
            entry.counterAxisAlignItems = "CENTER"
            entry.itemSpacing = 6
            entry.fills = []
            const dot = figma.createEllipse()
            entry.appendChild(dot)
            dot.name = "Swatch"
            dot.resize(8, 8)
            dot.fills = [paint(tone)]
            await label(entry, text, "fg-500", body, 11)
          }
          const defaultLegend =
            kind === "DonutChart" ||
            kind === "RadarChart" ||
            kind === "AreaChart" ||
            kind === "LineChart"
          legend.visible = defaultLegend
          legend.componentPropertyReferences = {
            visible: node.addComponentProperty("Show legend", "BOOLEAN", defaultLegend)
          }

          const exportGroup = figma.createFrame()
          topRow.appendChild(exportGroup)
          exportGroup.name = "Export"
          exportGroup.layoutMode = "HORIZONTAL"
          exportGroup.primaryAxisSizingMode = exportGroup.counterAxisSizingMode = "AUTO"
          exportGroup.itemSpacing = 4
          exportGroup.fills = []
          for (const fmt of ["PNG", "SVG"]) {
            const pill = figma.createFrame()
            exportGroup.appendChild(pill)
            pill.name = fmt
            pill.layoutMode = "HORIZONTAL"
            pill.primaryAxisSizingMode = pill.counterAxisSizingMode = "AUTO"
            pill.counterAxisAlignItems = "CENTER"
            pill.paddingTop = pill.paddingBottom = 3
            pill.paddingLeft = pill.paddingRight = 8
            pill.fills = [paint("surface")]
            pill.strokes = [paint("border-200")]
            pill.setBoundVariable("cornerRadius", vars.get("button-radius")!)
            await label(pill, fmt, "fg-500", button, 10)
          }
          exportGroup.visible = false
          exportGroup.componentPropertyReferences = {
            visible: node.addComponentProperty("Exportable", "BOOLEAN", false)
          }
        }
        const plot = figma.createFrame()
        node.appendChild(plot)
        plot.name = "Plot"
        plot.fills = []
        const width = spark ? 128 : 320
        const height = spark ? 40 : 168
        plot.resize(width, height)
        const rect = (
          name: string,
          x: number,
          y: number,
          w: number,
          h: number,
          tone: string,
          opacity = 1,
          radius = 0,
          topOnly = false
        ) => {
          const bar = figma.createRectangle()
          plot.appendChild(bar)
          bar.name = name
          bar.resize(w, h)
          bar.x = x
          bar.y = y
          bar.fills = [paint(tone)]
          bar.opacity = opacity
          if (radius > 0) {
            if (topOnly) {
              bar.topLeftRadius = bar.topRightRadius = radius
            } else {
              bar.cornerRadius = radius
            }
          }
          bar.constraints = { horizontal: "SCALE", vertical: "SCALE" }
        }
        const gradientPaint = (tone: string, topAlpha = 0.28): GradientPaint => {
          const base = k.colors[tone]?.[0] ?? { r: 0.16, g: 0.45, b: 0.82, a: 1 }
          return {
            type: "GRADIENT_LINEAR",
            gradientTransform: [
              [0, 1, 0],
              [-1, 0, 1]
            ],
            gradientStops: [
              { position: 0, color: { r: base.r, g: base.g, b: base.b, a: topAlpha } },
              { position: 1, color: { r: base.r, g: base.g, b: base.b, a: 0.02 } }
            ]
          }
        }
        const smoothPath = (pts: readonly [number, number][]) => {
          if (!pts.length) return ""
          let d = `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`
          for (let i = 0; i < pts.length - 1; i++) {
            const p0 = pts[Math.max(0, i - 1)]
            const p1 = pts[i]
            const p2 = pts[i + 1]
            const p3 = pts[Math.min(pts.length - 1, i + 2)]
            const cp1x = p1[0] + (p2[0] - p0[0]) / 6
            const cp1y = p1[1] + (p2[1] - p0[1]) / 6
            const cp2x = p2[0] - (p3[0] - p1[0]) / 6
            const cp2y = p2[1] - (p3[1] - p1[1]) / 6
            d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`
          }
          return d
        }
        const path = (
          name: string,
          data: string,
          tone: string,
          opts?: { fill?: boolean; gradient?: boolean; strokeWidth?: number; fillOpacity?: number }
        ) => {
          const fill = Boolean(opts?.fill || opts?.gradient)
          const strokeWidth = opts?.strokeWidth ?? 2
          const geometry =
            '<svg xmlns="http://www.w3.org/2000/svg" width="' +
            width +
            '" height="' +
            height +
            '" viewBox="0 0 ' +
            width +
            " " +
            height +
            '"><path d="' +
            data +
            '" fill="' +
            (fill ? "black" : "none") +
            '" stroke="' +
            (strokeWidth > 0 ? "black" : "none") +
            '" stroke-width="' +
            strokeWidth +
            '" stroke-linecap="round" stroke-linejoin="round"/></svg>'
          const shape = figma.createNodeFromSvg(geometry)
          plot.appendChild(shape)
          shape.name = name
          shape.constraints = { horizontal: "SCALE", vertical: "SCALE" }
          for (const vector of shape.findAll((child) => child.type === "VECTOR")) {
            if (vector.type !== "VECTOR") continue
            if (strokeWidth > 0 && vector.strokes.length) vector.strokes = [paint(tone)]
            else vector.strokes = []
            if (opts?.gradient) {
              vector.fills = [gradientPaint(tone, opts.fillOpacity ?? 0.28)]
            } else if (opts?.fill) {
              vector.fills = [paint(tone)]
              if (opts.fillOpacity !== undefined) vector.opacity = opts.fillOpacity
            }
          }
          return shape
        }
        const seriesA = [58, 112, 66, 118, 134, 122]
        const seriesB = [36, 62, 42, 74, 84, 72]
        const colors = ["primary", "secondary", "success", "info"]
        if (kind === "DonutChart" || kind === "GaugeChart") {
          const gauge = kind === "GaugeChart"
          const values = gauge ? [72, 28] : [44, 30, 16, 10]
          const gap = gauge ? 0.03 : 0.05
          let angle = gauge ? Math.PI : -Math.PI / 2
          for (const [index, value] of values.entries()) {
            const arc = figma.createEllipse()
            plot.appendChild(arc)
            arc.name =
              (gauge ? ["Value", "Remaining"][index] : "Segment " + (index + 1)) +
              " · " +
              value +
              "%"
            arc.resize(144, 144)
            arc.x = (width - 144) / 2
            arc.y = gauge ? 44 : 12
            const span = ((gauge ? Math.PI : 2 * Math.PI) * value) / 100
            arc.arcData = {
              startingAngle: angle + gap / 2,
              endingAngle: angle + span - gap / 2,
              innerRadius: gauge ? 0.8 : 0.72
            }
            arc.cornerRadius = gauge ? 8 : 4
            arc.fills = [paint(gauge && index === 1 ? "border-200" : colors[index])]
            angle += span
          }
          const valText = await label(plot, gauge ? "72%" : "2,480", "fg", heading, 22)
          valText.x = (width - valText.width) / 2
          valText.y = gauge ? 94 : 66
          const subText = await label(plot, gauge ? "SLA Score" : "Total", "fg-500", body, 11)
          subText.x = (width - subText.width) / 2
          subText.y = gauge ? 122 : 92
        } else if (kind === "HeatmapChart") {
          const steps = [0.12, 0.28, 0.48, 0.72, 1]
          for (let row = 0; row < 5; row++)
            for (let col = 0; col < 7; col++) {
              const level = (row * 3 + col * 5) % steps.length
              rect(
                "Day " + (col + 1) + ", row " + (row + 1),
                col * 44 + 8,
                row * 31 + 8,
                38,
                25,
                "primary",
                steps[level],
                5
              )
            }
        } else if (kind === "FunnelChart") {
          const stages: readonly [number, string, number][] = [
            [276, "Visits · 100%", 1],
            [218, "Signups · 74%", 0.78],
            [164, "Activated · 48%", 0.56],
            [114, "Converted · 26%", 0.36]
          ]
          for (const [index, [w, stageLabel, op]] of stages.entries()) {
            const x = (width - w) / 2
            const y = index * 40 + 4
            rect("Stage " + (index + 1), x, y, w, 32, "primary", op, 6)
            const st = await label(plot, stageLabel, index < 2 ? "primary-on" : "fg", button, 11)
            st.x = (width - st.width) / 2
            st.y = y + (32 - st.height) / 2
          }
        } else if (kind === "RadarChart") {
          const cx = width / 2
          const cy = height / 2
          const vertex = (radius: number, index: number) =>
            [
              (cx + Math.cos((index * Math.PI * 2) / 5 - Math.PI / 2) * radius).toFixed(1),
              (cy + Math.sin((index * Math.PI * 2) / 5 - Math.PI / 2) * radius).toFixed(1)
            ].join(" ")
          for (const radius of [22, 46, 70])
            path(
              "Grid " + radius,
              "M" + Array.from({ length: 5 }, (_, i) => vertex(radius, i)).join(" L") + " Z",
              "border-200",
              { strokeWidth: 1 }
            )
          const polyA = "M" + [64, 52, 60, 48, 66].map(vertex).join(" L") + " Z"
          const polyB = "M" + [44, 62, 42, 58, 40].map(vertex).join(" L") + " Z"
          path("Series 1 fill", polyA, "primary", { fill: true, strokeWidth: 0, fillOpacity: 0.2 })
          path("Series 1", polyA, "primary", { strokeWidth: 2 })
          path("Series 2 fill", polyB, "secondary", {
            fill: true,
            strokeWidth: 0,
            fillOpacity: 0.18
          })
          path("Series 2", polyB, "secondary", { strokeWidth: 2 })
        } else {
          const baseY = spark ? 36 : 154
          if (!spark)
            for (const y of [22, 66, 110, 154]) rect("Grid line", 0, y, width, 1, "border-100")
          if (kind === "BarChart" || kind === "ChartCanvas") {
            for (const [index, valA] of seriesA.entries()) {
              const valB = seriesB[index]
              const x = index * 52 + 12
              rect("Series 1 · " + (index + 1), x, baseY - valA, 16, valA, "primary", 1, 5, true)
              rect(
                "Series 2 · " + (index + 1),
                x + 20,
                baseY - valB,
                16,
                valB,
                "secondary",
                0.85,
                5,
                true
              )
            }
          } else {
            const toPts = (vals: readonly number[]): [number, number][] =>
              vals.map((v, i) => [
                (i * (width - 12)) / (vals.length - 1) + 6,
                baseY - v * (spark ? 0.24 : 0.96)
              ])
            const ptsA = toPts(seriesA)
            const ptsB = toPts(seriesB)
            const curveA = smoothPath(ptsA)
            const curveB = smoothPath(ptsB)
            if (kind === "AreaChart" || spark) {
              path(
                "Area 1",
                `${curveA} L ${ptsA[ptsA.length - 1][0].toFixed(1)} ${baseY} L ${ptsA[0][0].toFixed(1)} ${baseY} Z`,
                "primary",
                { gradient: true, strokeWidth: 0, fillOpacity: 0.28 }
              )
            }
            if (kind === "AreaChart") {
              path(
                "Area 2",
                `${curveB} L ${ptsB[ptsB.length - 1][0].toFixed(1)} ${baseY} L ${ptsB[0][0].toFixed(1)} ${baseY} Z`,
                "secondary",
                { gradient: true, strokeWidth: 0, fillOpacity: 0.24 }
              )
            }
            path("Series 1", curveA, "primary", { strokeWidth: 2 })
            if (!spark) path("Series 2", curveB, "secondary", { strokeWidth: 2 })
          }
        }
        if (["BarChart", "ChartCanvas", "LineChart", "AreaChart"].includes(kind)) {
          const axis = figma.createFrame()
          node.appendChild(axis)
          axis.name = "Horizontal axis"
          axis.layoutMode = "HORIZONTAL"
          axis.layoutSizingHorizontal = "FILL"
          axis.counterAxisSizingMode = "AUTO"
          axis.primaryAxisAlignItems = "SPACE_BETWEEN"
          axis.fills = []
          for (const labelText of ["Jun 1", "Jun 3", "Jun 5", "Jun 7", "Jun 9", "Jun 11"])
            await label(axis, labelText, "fg-500", body, 11)
        }
        masters.set(kind, node)
        panels.push({
          heading: await label(root, kind, "fg", heading, 22),
          content: node,
          width: node.width,
          height: node.height
        })
      }
    }
    if (plan) {
      for (const kind of ["MetricCard", "StatWidget", "StatGroup", "DataTableSkeleton"]) {
        if (!include(kind)) continue
        const node = figma.createComponent()
        root.appendChild(node)
        node.name = kind
        const group = kind === "StatGroup"
        node.layoutMode = group ? "HORIZONTAL" : "VERTICAL"
        node.primaryAxisSizingMode = node.counterAxisSizingMode = "AUTO"
        node.itemSpacing = 12
        node.fills = []
        if (group) {
          const widget = masters.get("StatWidget")
          if (widget) {
            for (const [title, value] of [
              ["Projects", "12"],
              ["Members", "28"],
              ["Reports", "6"]
            ]) {
              const instance = widget.createInstance()
              node.appendChild(instance)
              instance.name = title
              instance.isExposedInstance = true
              for (const key of Object.keys(instance.componentProperties)) {
                const property = key.split("#")[0]
                if (property === "Label" || property === "Value")
                  instance.setProperties({ [key]: property === "Label" ? title : value })
              }
            }
          }
        } else if (kind === "DataTableSkeleton") {
          const skeleton = masters.get("SkeletonLine")
          if (skeleton) {
            for (let index = 0; index < 5; index++) {
              const row = figma.createFrame()
              node.appendChild(row)
              row.name = index === 0 ? "Header" : "Row " + index
              row.layoutMode = "HORIZONTAL"
              row.primaryAxisSizingMode = row.counterAxisSizingMode = "AUTO"
              row.counterAxisAlignItems = "CENTER"
              row.paddingTop = row.paddingBottom = 8
              row.paddingLeft = row.paddingRight = 12
              row.itemSpacing = 16
              row.fills = index === 0 ? [paint("surface-100")] : []
              for (const [column, width] of [136, 104, 72].entries()) {
                const instance = skeleton.createInstance()
                row.appendChild(instance)
                instance.name = "Column " + (column + 1)
                instance.resize(width, index === 0 ? 12 : 16)
              }
            }
          }
        } else {
          const metric = kind === "MetricCard"
          node.resize(metric ? 256 : 160, 100)
          node.counterAxisSizingMode = "FIXED"
          node.primaryAxisSizingMode = "AUTO"
          node.paddingLeft = node.paddingRight = node.paddingTop = node.paddingBottom = 16
          node.fills = [paint("card-bg")]
          node.strokes = [paint("card-border")]
          node.setBoundVariable("cornerRadius", vars.get("card-radius")!)
          if (!metric) {
            const icon = figma.createFrame()
            node.appendChild(icon)
            icon.name = "Icon"
            icon.layoutMode = "HORIZONTAL"
            icon.resize(36, 36)
            icon.primaryAxisAlignItems = icon.counterAxisAlignItems = "CENTER"
            icon.fills = [paint("primary-light")]
            icon.setBoundVariable("cornerRadius", vars.get("radius-sm")!)
            placeIcon(icon, "LayoutGrid", "primary-ink", 18)
          }
          const lines = [
            ["Label", metric ? "Monthly active users" : "Projects", "fg-500", 14],
            ["Value", metric ? "12,540" : "12", "fg", 28]
          ] as const
          for (const [name, value, ink, size] of lines) {
            const text = await label(node, value, ink, name === "Value" ? heading : body, size)
            text.layoutSizingHorizontal = "FILL"
            text.textAutoResize = "HEIGHT"
            text.componentPropertyReferences = {
              characters: node.addComponentProperty(name, "TEXT", value)
            }
          }
          if (metric) {
            const detail = await label(node, "↑ 8.4% from last month", "success-ink", body, 13)
            detail.layoutSizingHorizontal = "FILL"
            detail.textAutoResize = "HEIGHT"
            detail.componentPropertyReferences = {
              characters: node.addComponentProperty("Detail", "TEXT", detail.characters)
            }
          }
        }
        masters.set(kind, node)
        panels.push({
          heading: await label(root, kind, "fg", heading, 22),
          content: node,
          width: node.width,
          height: node.height
        })
      }
    }
    if (plan) {
      for (const kind of ["HeroSection", "PricingCard", "ResourceCard"]) {
        if (!include(kind)) continue
        const hero = kind === "HeroSection"
        const pricing = kind === "PricingCard"
        const node = figma.createComponent()
        root.appendChild(node)
        node.name = kind
        node.layoutMode = "VERTICAL"
        node.resize(hero ? 560 : 320, 100)
        node.primaryAxisSizingMode = "AUTO"
        node.counterAxisSizingMode = "FIXED"
        node.counterAxisAlignItems = hero ? "CENTER" : "MIN"
        node.itemSpacing = hero ? 16 : 12
        node.paddingTop = node.paddingBottom = hero ? 36 : 20
        node.paddingLeft = node.paddingRight = hero ? 32 : 20
        node.fills = hero ? [] : [paint("card-bg")]
        if (!hero) {
          node.strokes = [paint("card-border")]
          node.setBoundVariable("cornerRadius", vars.get("card-radius")!)
        }
        const editable = async (
          property: string,
          value: string,
          ink: string,
          size: number,
          display = false
        ) => {
          const text = await label(node, value, ink, display ? heading : body, size)
          text.layoutSizingHorizontal = "FILL"
          text.textAutoResize = "HEIGHT"
          if (hero) text.textAlignHorizontal = "CENTER"
          text.componentPropertyReferences = {
            characters: node.addComponentProperty(property, "TEXT", value)
          }
          return text
        }
        if (!hero && !pricing) {
          const tile = figma.createFrame()
          node.appendChild(tile)
          tile.name = "Resource icon"
          tile.layoutMode = "HORIZONTAL"
          tile.resize(40, 40)
          tile.primaryAxisAlignItems = tile.counterAxisAlignItems = "CENTER"
          tile.fills = [paint("primary-light")]
          tile.setBoundVariable("cornerRadius", vars.get("radius-sm")!)
          placeIcon(tile, "ArrowUpRight", "primary-ink", 18)
        }
        await editable(
          "Title",
          hero ? "Build better interfaces" : pricing ? "Team" : "Design documentation",
          "fg",
          hero ? 36 : 20,
          true
        )
        if (pricing) {
          await editable("Price", "$24 / month", "fg", 28, true)
          for (const [index, feature] of [
            "Unlimited projects",
            "Shared component library",
            "Team permissions"
          ].entries()) {
            const row = figma.createFrame()
            node.appendChild(row)
            row.name = feature
            row.layoutMode = "HORIZONTAL"
            row.layoutSizingHorizontal = "FILL"
            row.counterAxisSizingMode = "AUTO"
            row.counterAxisAlignItems = "CENTER"
            row.fills = []
            row.itemSpacing = 8
            placeIcon(row, "Check", "success-ink", 14)
            const text = await label(row, feature, "fg")
            text.layoutGrow = 1
            text.componentPropertyReferences = {
              characters: node.addComponentProperty("Feature " + (index + 1), "TEXT", feature)
            }
          }
        } else {
          if (!hero) await editable("Identifier", "DESIGN-01", "fg-500", 12)
          await editable(
            "Description",
            hero
              ? "Use shared components and design tokens to build consistent products."
              : "Guidelines and resources for designing with TactUI.",
            "fg-500",
            hero ? 16 : 14
          )
        }
        const button = masters.get("Button")
        if ((hero || pricing) && button) {
          const action = button.createInstance()
          node.appendChild(action)
          action.name = "Primary action"
          action.isExposedInstance = true
          const key = Object.keys(action.componentProperties).find((property) =>
            property.startsWith("Label#")
          )
          if (key) action.setProperties({ [key]: hero ? "Get started" : "Choose plan" })
        }
        masters.set(kind, node)
        panels.push({
          heading: await label(root, kind, "fg", heading, 22),
          content: node,
          width: node.width,
          height: node.height
        })
      }
    }
    if (plan) {
      for (const kind of [
        "SidebarNavItem",
        "SidebarNavGroup",
        "Sidebar",
        "TopNav",
        "MobileTabBar"
      ]) {
        if (!include(kind)) continue
        const node = figma.createComponent()
        root.appendChild(node)
        node.name = kind
        const horizontal = ["SidebarNavItem", "TopNav", "MobileTabBar"].includes(kind)
        node.layoutMode = horizontal ? "HORIZONTAL" : "VERTICAL"
        node.primaryAxisSizingMode = node.counterAxisSizingMode = "AUTO"
        if (horizontal) node.counterAxisAlignItems = "CENTER"
        node.itemSpacing = 8
        node.fills = []
        const editable = async (
          parent: FrameNode | ComponentNode,
          key: string,
          value: string,
          ink = "fg",
          size = 14
        ) => {
          const title = await label(parent, value, ink, body, size)
          title.componentPropertyReferences = {
            characters: node.addComponentProperty(key, "TEXT", value)
          }
          return title
        }
        const append = (name: string, value?: string) => {
          const master = masters.get(name)
          if (!master) return
          const instance = master.createInstance()
          node.appendChild(instance)
          instance.name = value ?? name
          instance.isExposedInstance = true
          const field = Object.keys(instance.componentProperties).find((key) =>
            key.startsWith("Label#")
          )
          if (field && value) instance.setProperties({ [field]: value })
          return instance
        }
        if (kind === "SidebarNavItem") {
          node.resize(208, 36)
          node.primaryAxisSizingMode = "FIXED"
          node.counterAxisSizingMode = "FIXED"
          node.paddingLeft = node.paddingRight = 10
          node.fills = [paint("primary-light")]
          node.setBoundVariable("cornerRadius", vars.get("radius-sm")!)
          placeIcon(node, "LayoutGrid", "primary-ink", 16)
          const text = await editable(node, "Label", "Projects", "primary-ink")
          text.layoutGrow = 1
        } else if (kind === "SidebarNavGroup") {
          await editable(node, "Label", "Workspace", "fg-500", 12)
          for (const choice of ["Projects", "Activity", "Team"]) {
            const instance = append("SidebarNavItem", choice)
            if (instance && choice !== "Projects") {
              instance.fills = []
              const text = instance.findOne(
                (child) => child.type === "TEXT" && child.characters === choice
              )
              if (text?.type === "TEXT") text.fills = [paint("fg")]
            }
          }
        } else if (kind === "Sidebar") {
          node.resize(248, 420)
          node.primaryAxisSizingMode = node.counterAxisSizingMode = "FIXED"
          node.paddingLeft = node.paddingRight = node.paddingTop = node.paddingBottom = 16
          node.itemSpacing = 18
          node.fills = [paint("surface")]
          node.strokes = [paint("border-200")]
          await editable(node, "Label", "Workspace", "fg", 18)
          const navigation = append("SidebarNavGroup", "Main navigation")
          if (navigation) navigation.layoutSizingHorizontal = "FILL"
        } else {
          const mobile = kind === "MobileTabBar"
          node.resize(mobile ? 360 : 560, 56)
          node.primaryAxisSizingMode = node.counterAxisSizingMode = "FIXED"
          node.paddingLeft = node.paddingRight = mobile ? 8 : 16
          node.fills = [paint("surface")]
          node.strokes = [paint("border-200")]
          if (!mobile) await editable(node, "Brand", "Workspace", "fg", 16)
          const links: [IconName | "", string][] = mobile
            ? [
                ["Home", "Home"],
                ["LayoutGrid", "Projects"],
                ["Settings", "Settings"]
              ]
            : [
                ["", "Projects"],
                ["", "Activity"],
                ["", "Team"]
              ]
          for (const [index, [icon, value]] of links.entries()) {
            const item = figma.createFrame()
            node.appendChild(item)
            item.name = value
            item.layoutMode = mobile ? "VERTICAL" : "HORIZONTAL"
            item.primaryAxisSizingMode = item.counterAxisSizingMode = "AUTO"
            item.counterAxisAlignItems = item.primaryAxisAlignItems = "CENTER"
            item.itemSpacing = 3
            item.paddingLeft = item.paddingRight = 8
            item.paddingTop = item.paddingBottom = 4
            item.fills = index === 0 && !mobile ? [paint("primary-light")] : []
            item.setBoundVariable("cornerRadius", vars.get("radius-sm")!)
            if (mobile) item.layoutSizingHorizontal = "FILL"
            if (icon) placeIcon(item, icon, index === 0 ? "primary-ink" : "fg-500", 16)
            await editable(
              item,
              "Link " + (index + 1),
              value,
              index === 0 ? "primary-ink" : "fg-500",
              mobile ? 11 : 14
            )
          }
        }
        masters.set(kind, node)
        panels.push({
          heading: await label(root, kind, "fg", heading, 22),
          content: node,
          width: node.width,
          height: node.height
        })
      }
    }
    if (plan) {
      for (const kind of ["AspectRatio", "Container", "Splitter", "AppShell"]) {
        if (!include(kind)) continue
        const node = figma.createComponent()
        root.appendChild(node)
        node.name = kind
        node.fills = []
        if (kind === "AspectRatio") {
          node.resize(320, 180)
          node.fills = [paint("surface-100")]
          node.clipsContent = true
          node.lockAspectRatio()
          const media = figma.createRectangle()
          node.appendChild(media)
          media.name = "Media"
          media.resize(320, 180)
          media.fills = [paint("surface-200")]
          media.constraints = { horizontal: "STRETCH", vertical: "STRETCH" }
          const caption = await label(node, "16:9", "fg-500", body)
          caption.x = (320 - caption.width) / 2
          caption.y = (180 - caption.height) / 2
          caption.constraints = { horizontal: "CENTER", vertical: "CENTER" }
        } else {
          const splitter = kind === "Splitter"
          const shell = kind === "AppShell"
          node.layoutMode = splitter ? "HORIZONTAL" : "VERTICAL"
          node.resize(shell ? 840 : splitter ? 560 : 640, shell ? 472 : splitter ? 240 : 160)
          node.primaryAxisSizingMode = node.counterAxisSizingMode = "FIXED"
          if (kind === "Container") {
            node.paddingTop = node.paddingBottom = 16
            node.paddingLeft = node.paddingRight = 24
            const content = figma.createFrame()
            node.appendChild(content)
            content.name = "Content"
            content.layoutSizingHorizontal = content.layoutSizingVertical = "FILL"
            content.fills = [paint("surface-100")]
          } else if (splitter) {
            for (const [index, name] of ["First panel", "Second panel"].entries()) {
              if (index === 1) {
                const handle = masters.get("ResizeHandle")?.createInstance()
                if (handle) {
                  node.appendChild(handle)
                  handle.name = "Resize handle"
                  if ("Orientation" in handle.componentProperties)
                    handle.setProperties({ Orientation: "Vertical" })
                  handle.layoutSizingVertical = "FILL"
                }
              }
              const pane = figma.createFrame()
              node.appendChild(pane)
              pane.name = name
              pane.layoutMode = "VERTICAL"
              pane.layoutSizingHorizontal = pane.layoutSizingVertical = "FILL"
              pane.paddingTop = pane.paddingLeft = 16
              pane.fills = [paint(index === 0 ? "surface-100" : "surface")]
              await label(pane, name, "fg-500")
            }
          } else {
            const top = masters.get("TopNav")?.createInstance()
            if (top) {
              node.appendChild(top)
              top.name = "Top navigation"
              top.layoutSizingHorizontal = "FILL"
              top.isExposedInstance = true
            }
            const bodyFrame = figma.createFrame()
            node.appendChild(bodyFrame)
            bodyFrame.name = "Page layout"
            bodyFrame.layoutMode = "HORIZONTAL"
            bodyFrame.layoutSizingHorizontal = bodyFrame.layoutSizingVertical = "FILL"
            bodyFrame.fills = []
            const sidebar = masters.get("Sidebar")?.createInstance()
            if (sidebar) {
              bodyFrame.appendChild(sidebar)
              sidebar.name = "Sidebar"
              sidebar.layoutSizingVertical = "FILL"
              sidebar.isExposedInstance = true
              sidebar.componentPropertyReferences = {
                visible: node.addComponentProperty("Show sidebar", "BOOLEAN", true)
              }
            }
            const content = figma.createFrame()
            bodyFrame.appendChild(content)
            content.name = "Main content"
            content.layoutMode = "VERTICAL"
            content.layoutSizingHorizontal = content.layoutSizingVertical = "FILL"
            content.paddingTop =
              content.paddingRight =
              content.paddingBottom =
              content.paddingLeft =
                24
            content.itemSpacing = 12
            content.fills = [paint("bg")]
            const header = masters.get("PageHeader")?.createInstance()
            if (header) {
              content.appendChild(header)
              header.layoutSizingHorizontal = "FILL"
              header.isExposedInstance = true
            }
            const title = await label(content, "Page content", "fg-500")
            title.componentPropertyReferences = {
              characters: node.addComponentProperty("Content label", "TEXT", title.characters)
            }
          }
        }
        masters.set(kind, node)
        panels.push({
          heading: await label(root, kind, "fg", heading, 22),
          content: node,
          width: node.width,
          height: node.height
        })
      }
    }
    if (plan) {
      for (const kind of ["Accordion", "Collapse"]) {
        if (!include(kind)) continue
        const accordion = kind === "Accordion"
        const entries = accordion
          ? [
              ["Getting started", "Install the package and import the shared theme."],
              ["Customization", "Adjust colors, typography and component tokens."],
              ["Accessibility", "Use the keyboard to move between controls."]
            ]
          : [["Details", "Additional information about this project."]]
        const nodes: ComponentNode[] = []
        const triggers: FrameNode[][] = []
        const headings: TextNode[][] = []
        const bodies = new Map<number, TextNode>()
        for (let active = -1; active < entries.length; active++) {
          const node = figma.createComponent()
          root.appendChild(node)
          node.name = "Open=" + (active < 0 ? "None" : String(active + 1))
          node.layoutMode = "VERTICAL"
          node.resize(360, 100)
          node.counterAxisSizingMode = "FIXED"
          node.primaryAxisSizingMode = "AUTO"
          node.itemSpacing = 4
          node.fills = []
          const buttons: FrameNode[] = []
          const titles: TextNode[] = []
          for (const [index, [title, description]] of entries.entries()) {
            const item = figma.createFrame()
            node.appendChild(item)
            item.name = title
            item.layoutMode = "VERTICAL"
            item.layoutSizingHorizontal = "FILL"
            item.primaryAxisSizingMode = "AUTO"
            item.fills = [paint("surface")]
            item.strokes = [paint("border-200")]
            item.setBoundVariable("cornerRadius", vars.get("radius-sm")!)
            const trigger = figma.createFrame()
            item.appendChild(trigger)
            trigger.name = "Trigger"
            trigger.layoutMode = "HORIZONTAL"
            trigger.layoutSizingHorizontal = "FILL"
            trigger.counterAxisSizingMode = "AUTO"
            trigger.counterAxisAlignItems = "CENTER"
            trigger.paddingTop = trigger.paddingBottom = 10
            trigger.paddingLeft = trigger.paddingRight = 12
            trigger.itemSpacing = 10
            trigger.fills = index === active ? [paint("surface-100")] : []
            const titleNode = await label(trigger, title, "fg", button)
            titleNode.layoutGrow = 1
            titles.push(titleNode)
            buttons.push(trigger)
            placeIcon(trigger, index === active ? "ChevronUp" : "ChevronDown", "fg-500", 16)
            if (index === active) {
              const content = figma.createFrame()
              item.appendChild(content)
              content.name = "Content"
              content.layoutMode = "VERTICAL"
              content.layoutSizingHorizontal = "FILL"
              content.primaryAxisSizingMode = "AUTO"
              content.paddingTop =
                content.paddingBottom =
                content.paddingLeft =
                content.paddingRight =
                  12
              content.fills = []
              const detail = await label(content, description, "fg-500")
              detail.layoutSizingHorizontal = "FILL"
              detail.textAutoResize = "HEIGHT"
              bodies.set(index, detail)
            }
          }
          node.x = (nodes.length % 2) * 388
          node.y =
            nodes.length >= 2 ? Math.max(...nodes.slice(0, 2).map((other) => other.height)) + 24 : 0
          nodes.push(node)
          triggers.push(buttons)
          headings.push(titles)
        }
        const set = figma.combineAsVariants(nodes, root)
        set.name = kind
        for (const [index, [title, description]] of entries.entries()) {
          const name = set.addComponentProperty("Heading " + (index + 1), "TEXT", title)
          for (const row of headings) row[index].componentPropertyReferences = { characters: name }
          const detail = bodies.get(index)!
          detail.componentPropertyReferences = {
            characters: set.addComponentProperty("Content " + (index + 1), "TEXT", description)
          }
        }
        for (const [active, buttons] of triggers.entries()) {
          for (const [index, trigger] of buttons.entries()) {
            await trigger.setReactionsAsync([
              {
                trigger: { type: "ON_CLICK" },
                actions: [
                  {
                    type: "NODE",
                    destinationId: nodes[active === index + 1 ? 0 : index + 1].id,
                    navigation: "CHANGE_TO",
                    transition: null,
                    preserveScrollPosition: false
                  }
                ]
              }
            ])
          }
        }
        masters.set(kind, nodes[0])
        panels.push({
          heading: await label(root, kind, "fg", heading, 22),
          content: set,
          width: set.width,
          height: set.height
        })
      }
    }
    if (plan) {
      for (const kind of ["Tabs", "Listbox", "Toolbar", "ListGroup"]) {
        if (!include(kind)) continue
        const tabs = kind === "Tabs"
        const listbox = kind === "Listbox"
        const toolbar = kind === "Toolbar"
        const titles = tabs
          ? ["Overview", "Activity", "Settings"]
          : listbox
            ? ["Design", "Engineering", "Product"]
            : toolbar
              ? ["Bold", "Italic", "Align left"]
              : ["Design system", "Release notes", "Documentation"]
        const values = tabs || listbox ? [0, 1, 2] : [0]
        const nodes: ComponentNode[] = []
        const buttons: FrameNode[][] = []
        for (const active of values) {
          const node = figma.createComponent()
          root.appendChild(node)
          node.name = "Active=" + titles[active]
          node.layoutMode = toolbar ? "HORIZONTAL" : "VERTICAL"
          node.primaryAxisSizingMode = node.counterAxisSizingMode = "AUTO"
          node.itemSpacing = 6
          node.fills = listbox || toolbar ? [paint("surface")] : []
          if (listbox || toolbar) {
            node.strokes = [paint("border-200")]
            node.setBoundVariable("cornerRadius", vars.get("input-radius")!)
            node.paddingTop = node.paddingBottom = node.paddingLeft = node.paddingRight = 6
          }
          let row: FrameNode | ComponentNode = node
          if (tabs) {
            row = figma.createFrame()
            node.appendChild(row)
            row.name = "Tabs"
            row.layoutMode = "HORIZONTAL"
            row.primaryAxisSizingMode = row.counterAxisSizingMode = "AUTO"
            row.itemSpacing = 4
            row.fills = []
          }
          const click: FrameNode[] = []
          for (const [index, title] of titles.entries()) {
            const master = masters.get(kind === "ListGroup" ? "ListItem" : "Button")
            if ((toolbar || kind === "ListGroup") && master) {
              const instance = master.createInstance()
              row.appendChild(instance)
              instance.name = title
              instance.isExposedInstance = true
              const property = Object.keys(instance.componentProperties).find((key) =>
                key.startsWith("Label#")
              )
              if (property) instance.setProperties({ [property]: title })
              continue
            }
            const item = figma.createFrame()
            row.appendChild(item)
            item.name = title
            item.layoutMode = "HORIZONTAL"
            item.primaryAxisSizingMode = item.counterAxisSizingMode = "AUTO"
            item.counterAxisAlignItems = "CENTER"
            item.itemSpacing = 8
            item.paddingTop = item.paddingBottom = 8
            item.paddingLeft = item.paddingRight = 12
            if (listbox) {
              item.resize(208, 34)
              item.primaryAxisSizingMode = "FIXED"
            }
            item.fills = index === active ? [paint("primary-light")] : []
            item.setBoundVariable("cornerRadius", vars.get("radius-sm")!)
            const text = await label(item, title, index === active ? "primary-ink" : "fg")
            if (listbox) text.layoutGrow = 1
            if (listbox && index === active) placeIcon(item, "Check", "primary-ink", 14)
            click.push(item)
          }
          if (tabs) {
            const content = figma.createFrame()
            node.appendChild(content)
            content.name = "Tab panel"
            content.layoutMode = "VERTICAL"
            content.layoutSizingHorizontal = "FILL"
            content.primaryAxisSizingMode = "AUTO"
            content.paddingTop =
              content.paddingBottom =
              content.paddingLeft =
              content.paddingRight =
                16
            content.fills = [paint("surface-100")]
            content.setBoundVariable("cornerRadius", vars.get("radius-sm")!)
            await label(
              content,
              ["Project summary", "Recent updates", "Workspace preferences"][active],
              "fg"
            )
          }
          node.y = nodes.reduce((height, other) => height + other.height + 24, 0)
          nodes.push(node)
          buttons.push(click)
        }
        const set = nodes.length === 1 ? nodes[0] : figma.combineAsVariants(nodes, root)
        set.name = kind
        for (const [active, items] of buttons.entries())
          for (const [index, item] of items.entries()) {
            if (nodes.length === 1 || active === index) continue
            await item.setReactionsAsync([
              {
                trigger: { type: "ON_CLICK" },
                actions: [
                  {
                    type: "NODE",
                    destinationId: nodes[index].id,
                    navigation: "CHANGE_TO",
                    transition: null,
                    preserveScrollPosition: false
                  }
                ]
              }
            ])
          }
        masters.set(kind, nodes[0])
        panels.push({
          heading: await label(root, kind, "fg", heading, 22),
          content: set,
          width: set.width,
          height: set.height
        })
      }
    }
    if (plan && include("DataToolbar")) {
      const node = figma.createComponent()
      root.appendChild(node)
      node.name = "DataToolbar"
      node.layoutMode = "HORIZONTAL"
      node.resize(528, 48)
      node.primaryAxisSizingMode = "FIXED"
      node.counterAxisSizingMode = "AUTO"
      node.counterAxisAlignItems = "CENTER"
      node.layoutWrap = "WRAP"
      node.itemSpacing = node.counterAxisSpacing = 8
      node.fills = []
      for (const key of ["SearchField", "FilterMenu", "SortingMenu"]) {
        const widget = masters.get(key)?.createInstance()
        if (!widget) continue
        node.appendChild(widget)
        widget.name = key
        widget.isExposedInstance = true
        if (key === "SearchField") {
          widget.resize(208, widget.height)
          widget.layoutGrow = 1
        }
      }
      masters.set(node.name, node)
      panels.push({
        heading: await label(root, node.name, "fg", heading, 22),
        content: node,
        width: node.width,
        height: node.height
      })
    }
    if (plan) {
      for (const kind of ["UploadDropzone", "AttachmentPreview", "ImageUndoOverlay"]) {
        if (!include(kind)) continue
        const upload = kind === "UploadDropzone"
        const undo = kind === "ImageUndoOverlay"
        const node = figma.createComponent()
        root.appendChild(node)
        node.name = kind
        node.layoutMode = upload ? "VERTICAL" : "HORIZONTAL"
        node.resize(upload ? 360 : 340, 100)
        node.primaryAxisSizingMode = upload ? "AUTO" : "FIXED"
        node.counterAxisSizingMode = upload ? "FIXED" : "AUTO"
        node.counterAxisAlignItems = "CENTER"
        node.paddingTop = node.paddingBottom = upload ? 24 : 12
        node.paddingLeft = node.paddingRight = 16
        node.itemSpacing = 10
        node.fills = [paint(upload ? "surface-100" : "surface")]
        node.strokes = [paint("border-200")]
        if (upload) node.dashPattern = [5, 4]
        node.setBoundVariable("cornerRadius", vars.get("card-radius")!)
        if (!undo) {
          const icon = figma.createFrame()
          node.appendChild(icon)
          icon.name = upload ? "Upload icon" : "Attachment icon"
          icon.layoutMode = "HORIZONTAL"
          icon.resize(32, 32)
          icon.primaryAxisAlignItems = icon.counterAxisAlignItems = "CENTER"
          icon.fills = [paint("primary-light")]
          icon.setBoundVariable("cornerRadius", vars.get("radius-sm")!)
          placeIcon(icon, upload ? "Upload" : "Paperclip", "primary-ink", 16)
        }
        const copy = figma.createFrame()
        node.appendChild(copy)
        copy.name = "Text"
        copy.layoutMode = "VERTICAL"
        copy.primaryAxisSizingMode = "AUTO"
        copy.layoutSizingHorizontal = "FILL"
        copy.itemSpacing = 4
        copy.fills = []
        const title = await label(
          copy,
          upload ? "Drop files here" : undo ? "Image removed" : "Project brief.pdf",
          "fg",
          button
        )
        title.layoutSizingHorizontal = "FILL"
        title.textAutoResize = "HEIGHT"
        if (upload) title.textAlignHorizontal = "CENTER"
        title.componentPropertyReferences = {
          characters: node.addComponentProperty("Title", "TEXT", title.characters)
        }
        if (!undo) {
          const detail = await label(
            copy,
            upload ? "Drag a file here or browse your device" : "PDF · 2.4 MB",
            "fg-500",
            body,
            12
          )
          detail.layoutSizingHorizontal = "FILL"
          detail.textAutoResize = "HEIGHT"
          if (upload) detail.textAlignHorizontal = "CENTER"
          detail.componentPropertyReferences = {
            characters: node.addComponentProperty("Description", "TEXT", detail.characters)
          }
        }
        const action = masters.get("Button")?.createInstance()
        if (action) {
          node.appendChild(action)
          action.name = upload ? "Browse files" : undo ? "Undo" : "Remove"
          action.isExposedInstance = true
          const property = Object.keys(action.componentProperties).find((key) =>
            key.startsWith("Label#")
          )
          if (property) action.setProperties({ [property]: action.name })
        }
        masters.set(kind, node)
        panels.push({
          heading: await label(root, kind, "fg", heading, 22),
          content: node,
          width: node.width,
          height: node.height
        })
      }
    }
    if (plan) {
      for (const kind of ["ImageItem", "ImagesPanel", "ImageManagerDialog", "ImagePreviewDialog"]) {
        if (!include(kind)) continue
        const node = figma.createComponent()
        root.appendChild(node)
        node.name = kind
        node.layoutMode = "VERTICAL"
        node.counterAxisSizingMode = "AUTO"
        node.itemSpacing = 12
        node.fills = []
        const frame = (name: string, direction: "HORIZONTAL" | "VERTICAL" = "HORIZONTAL") => {
          const child = figma.createFrame()
          node.appendChild(child)
          child.name = name
          child.layoutMode = direction
          child.primaryAxisSizingMode = child.counterAxisSizingMode = "AUTO"
          child.itemSpacing = 8
          child.fills = []
          return child
        }
        const editable = async (
          parent: FrameNode | ComponentNode,
          key: string,
          value: string,
          size = 14
        ) => {
          const text = await label(parent, value, "fg", size > 14 ? heading : body, size)
          text.componentPropertyReferences = {
            characters: node.addComponentProperty(key, "TEXT", value)
          }
          return text
        }
        const media = (w: number, h: number) => {
          const image = figma.createRectangle()
          node.appendChild(image)
          image.name = "Replace with image"
          image.resize(w, h)
          image.fills = [paint("surface-200")]
          image.setBoundVariable("cornerRadius", vars.get("radius-sm")!)
          return image
        }
        const append = (parent: FrameNode | ComponentNode, key: string) => {
          const instance = masters.get(key)?.createInstance()
          if (!instance) return
          parent.appendChild(instance)
          instance.name = key
          instance.isExposedInstance = true
          return instance
        }
        if (kind === "ImageItem") {
          media(112, 80)
          const caption = frame("Caption")
          await editable(caption, "Filename", "cover.png", 12)
          placeIcon(caption, "X", "fg-500", 12)
        } else if (kind === "ImagesPanel") {
          await editable(node, "Title", "Images", 18)
          const gallery = frame("Gallery")
          for (const filename of ["cover.png", "detail.png", "preview.png"]) {
            const instance = append(gallery, "ImageItem")
            if (!instance) continue
            const field = Object.keys(instance.componentProperties).find((key) =>
              key.startsWith("Filename#")
            )
            if (field) instance.setProperties({ [field]: filename })
          }
          append(node, "UploadDropzone")
        } else {
          node.fills = [paint("surface")]
          node.strokes = [paint("border-200")]
          node.paddingTop = node.paddingBottom = node.paddingLeft = node.paddingRight = 20
          node.setBoundVariable("cornerRadius", vars.get("card-radius")!)
          const title = frame("Header")
          title.layoutSizingHorizontal = "FILL"
          const caption = await editable(
            title,
            "Title",
            kind === "ImageManagerDialog" ? "Manage images" : "cover.png",
            18
          )
          caption.layoutGrow = 1
          placeIcon(title, "X", "fg-500", 16)
          if (kind === "ImageManagerDialog") append(node, "ImagesPanel")
          else {
            media(432, 256)
            const footer = frame("Image navigation")
            footer.layoutSizingHorizontal = "FILL"
            footer.primaryAxisAlignItems = "SPACE_BETWEEN"
            placeIcon(footer, "ChevronLeft", "fg-500", 16)
            await editable(footer, "Position", "1 / 3", 12)
            placeIcon(footer, "ChevronRight", "fg-500", 16)
          }
        }
        masters.set(kind, node)
        panels.push({
          heading: await label(root, kind, "fg", heading, 22),
          content: node,
          width: node.width,
          height: node.height
        })
      }
    }
    if (plan) {
      for (const kind of ["ChatMessage", "ChatComposer", "ChatThinkingIndicator"]) {
        if (!include(kind)) continue
        const nodes: ComponentNode[] = []
        const variants =
          kind === "ChatMessage"
            ? ["Assistant", "User"]
            : kind === "ChatComposer"
              ? ["Empty", "Draft"]
              : ["Default"]
        for (const [index, variant] of variants.entries()) {
          const node = figma.createComponent()
          root.appendChild(node)
          node.name = (kind === "ChatMessage" ? "Role=" : "State=") + variant
          node.layoutMode = kind === "ChatThinkingIndicator" ? "HORIZONTAL" : "VERTICAL"
          node.primaryAxisSizingMode = node.counterAxisSizingMode = "AUTO"
          node.itemSpacing = 10
          node.fills = []
          if (kind === "ChatThinkingIndicator") {
            node.counterAxisAlignItems = "CENTER"
            for (let dot = 0; dot < 3; dot++) {
              const mark = figma.createEllipse()
              node.appendChild(mark)
              mark.name = "Dot " + (dot + 1)
              mark.resize(6, 6)
              mark.fills = [paint("primary")]
              mark.opacity = 1 - dot * 0.25
            }
            await label(node, "Thinking…", "fg-500", body, 13)
          } else if (kind === "ChatMessage") {
            const user = variant === "User"
            node.resize(360, 100)
            node.primaryAxisSizingMode = "AUTO"
            node.counterAxisSizingMode = "FIXED"
            node.counterAxisAlignItems = user ? "MAX" : "MIN"
            const sender = await label(node, user ? "You" : "Assistant", "fg-500", body, 12)
            sender.name = "Sender"
            const bubble = figma.createFrame()
            node.appendChild(bubble)
            bubble.name = "Message bubble"
            bubble.layoutMode = "VERTICAL"
            bubble.resize(310, 60)
            bubble.primaryAxisSizingMode = "AUTO"
            bubble.counterAxisSizingMode = "FIXED"
            bubble.paddingTop = bubble.paddingBottom = 10
            bubble.paddingLeft = bubble.paddingRight = 14
            bubble.fills = [paint(user ? "primary-light" : "surface-100")]
            bubble.setBoundVariable("cornerRadius", vars.get("card-radius")!)
            const content = await label(
              bubble,
              user
                ? "Can you summarize the project updates?"
                : "The design review is complete. The next step is to share the updated components with the team.",
              "fg"
            )
            content.name = "Message"
            content.layoutSizingHorizontal = "FILL"
            content.textAutoResize = "HEIGHT"
            await label(node, "10:24", "fg-500", body, 11)
          } else {
            node.resize(420, 100)
            node.primaryAxisSizingMode = "AUTO"
            node.counterAxisSizingMode = "FIXED"
            node.paddingLeft = node.paddingRight = node.paddingTop = node.paddingBottom = 12
            node.fills = [paint("surface")]
            node.strokes = [paint("border-200")]
            node.setBoundVariable("cornerRadius", vars.get("card-radius")!)
            const content = await label(
              node,
              variant === "Draft" ? "Can you review the design?" : "Write a message…",
              variant === "Draft" ? "fg" : "fg-500"
            )
            content.name = "Message"
            content.layoutSizingHorizontal = "FILL"
            content.textAutoResize = "HEIGHT"
            const footer = figma.createFrame()
            node.appendChild(footer)
            footer.name = "Composer actions"
            footer.layoutMode = "HORIZONTAL"
            footer.layoutSizingHorizontal = "FILL"
            footer.counterAxisSizingMode = "AUTO"
            footer.counterAxisAlignItems = "CENTER"
            footer.primaryAxisAlignItems = "SPACE_BETWEEN"
            footer.fills = []
            placeIcon(footer, "Plus", "fg-500", 16)
            const action = masters.get("Button")?.createInstance()
            if (action) {
              footer.appendChild(action)
              action.name = "Send"
              action.isExposedInstance = true
              const property = Object.keys(action.componentProperties).find((key) =>
                key.startsWith("Label#")
              )
              if (property) action.setProperties({ [property]: "Send" })
              if (variant === "Empty") action.opacity = 0.5
            }
          }
          node.y = index * 144
          nodes.push(node)
        }
        const set = nodes.length === 1 ? nodes[0] : figma.combineAsVariants(nodes, root)
        set.name = kind
        for (const variant of nodes) {
          const message = variant.findOne(
            (child) => child.type === "TEXT" && child.name === "Message"
          )
          if (message?.type === "TEXT") {
            message.componentPropertyReferences = {
              characters: set.addComponentProperty(
                "Message " + variant.name.split("=")[1],
                "TEXT",
                message.characters
              )
            }
          }
        }
        masters.set(kind, nodes[0])
        panels.push({
          heading: await label(root, kind, "fg", heading, 22),
          content: set,
          width: set.width,
          height: set.height
        })
      }
    }
    if (plan) {
      for (const kind of ["FormField", "FormSection", "Form", "AuthForm"]) {
        if (!include(kind)) continue
        const node = figma.createComponent()
        root.appendChild(node)
        node.name = kind
        node.layoutMode = "VERTICAL"
        node.resize(kind === "AuthForm" ? 360 : 420, 100)
        node.counterAxisSizingMode = "FIXED"
        node.primaryAxisSizingMode = "AUTO"
        node.itemSpacing = kind === "FormField" ? 6 : 16
        node.fills = []
        if (kind === "AuthForm") {
          node.paddingLeft = node.paddingRight = node.paddingTop = node.paddingBottom = 24
          node.fills = [paint("surface")]
          node.strokes = [paint("border-200")]
          node.setBoundVariable("cornerRadius", vars.get("card-radius")!)
        }
        const editable = async (key: string, value: string, ink = "fg", size = 14) => {
          const text = await label(node, value, ink, size > 14 ? heading : body, size)
          text.layoutSizingHorizontal = "FILL"
          text.textAutoResize = "HEIGHT"
          text.componentPropertyReferences = {
            characters: node.addComponentProperty(key, "TEXT", value)
          }
          return text
        }
        const append = (key: string, values: Record<string, string> = {}) => {
          const instance = masters.get(key)?.createInstance()
          if (!instance) return
          node.appendChild(instance)
          instance.name = key
          instance.layoutSizingHorizontal = "FILL"
          instance.isExposedInstance = true
          for (const property of Object.keys(instance.componentProperties)) {
            const value = values[property.split("#")[0]]
            if (value) instance.setProperties({ [property]: value })
          }
          return instance
        }
        if (kind === "FormField") {
          await editable("Label", "Email address")
          await editable("Description", "Use your work email.", "fg-500", 12)
          append("Input", { Label: "name@example.com" })
          const error = await editable("Error", "Enter a valid email address.", "danger-ink", 12)
          error.visible = false
          error.componentPropertyReferences = {
            ...error.componentPropertyReferences,
            visible: node.addComponentProperty("Show error", "BOOLEAN", false)
          }
        } else if (kind === "FormSection") {
          await editable("Title", "Profile", "fg", 20)
          await editable("Description", "Update your account details.", "fg-500")
          append("FormField")
        } else if (kind === "Form") {
          append("FormSection")
          append("Button", { Label: "Save changes" })
        } else {
          await editable("Title", "Sign in", "fg", 24)
          await editable("Description", "Enter your credentials to continue.", "fg-500")
          const email = append("FormField", { Label: "Email address" })
          if (email) email.name = "Email field"
          const password = append("FormField", {
            Label: "Password",
            Description: "Enter your account password."
          })
          if (password) {
            password.name = "Password field"
            const input = password.findOne(
              (child) => child.type === "INSTANCE" && child.name === "Input"
            )
            if (input?.type === "INSTANCE") {
              const property = Object.keys(input.componentProperties).find((key) =>
                key.startsWith("Label#")
              )
              if (property) input.setProperties({ [property]: "••••••••" })
            }
          }
          const remember = append("Checkbox", { Label: "Remember me" })
          if (remember) remember.layoutSizingHorizontal = "HUG"
          append("Button", { Label: "Sign in" })
        }
        masters.set(kind, node)
        panels.push({
          heading: await label(root, kind, "fg", heading, 22),
          content: node,
          width: node.width,
          height: node.height
        })
      }
    }
    if (plan) {
      const steps = ["Workspace", "Plan", "Review"]
      const steppers: ComponentNode[] = []
      for (const kind of ["Stepper", "FormWizard", "AutoForm"]) {
        if (!include(kind)) continue
        const wizard = kind === "FormWizard"
        const stepper = kind === "Stepper"
        const nodes: ComponentNode[] = []
        const next: FrameNode[] = []
        for (const [index] of (wizard || stepper ? steps : ["Workspace details"]).entries()) {
          const node = figma.createComponent()
          root.appendChild(node)
          node.name = "Step=" + (index + 1)
          node.layoutMode = stepper ? "HORIZONTAL" : "VERTICAL"
          node.resize(400, 100)
          node.primaryAxisSizingMode = stepper ? "FIXED" : "AUTO"
          node.counterAxisSizingMode = stepper ? "AUTO" : "FIXED"
          node.counterAxisAlignItems = stepper ? "CENTER" : "MIN"
          node.itemSpacing = stepper ? 10 : 16
          node.fills = wizard ? [paint("surface")] : []
          if (wizard) {
            node.strokes = [paint("border-200")]
            node.setBoundVariable("cornerRadius", vars.get("card-radius")!)
            node.paddingTop = node.paddingBottom = node.paddingLeft = node.paddingRight = 16
          }
          if (stepper) {
            for (const [position, caption] of steps.entries()) {
              const item = figma.createFrame()
              node.appendChild(item)
              item.name = caption
              item.layoutMode = "HORIZONTAL"
              item.layoutSizingHorizontal = "FILL"
              item.counterAxisSizingMode = "AUTO"
              item.counterAxisAlignItems = "CENTER"
              item.itemSpacing = 6
              item.fills = []
              const badge = figma.createFrame()
              item.appendChild(badge)
              badge.name = "Step marker"
              badge.layoutMode = "HORIZONTAL"
              badge.resize(26, 26)
              badge.primaryAxisAlignItems = badge.counterAxisAlignItems = "CENTER"
              badge.setBoundVariable("cornerRadius", vars.get("radius-control")!)
              badge.fills = [
                paint(
                  position === index
                    ? "primary"
                    : position < index
                      ? "primary-light"
                      : "surface-100"
                )
              ]
              if (position < index) {
                placeIcon(badge, "Check", "primary-ink", 12)
              } else {
                await label(
                  badge,
                  String(position + 1),
                  position === index ? "primary-on" : "fg-500",
                  body,
                  12
                )
              }
              await label(item, caption, position === index ? "fg" : "fg-500", body, 13)
            }
            steppers.push(node)
          } else {
            if (wizard) {
              const progress = figma.createFrame()
              node.appendChild(progress)
              progress.name = "Steps"
              progress.layoutMode = "HORIZONTAL"
              progress.layoutSizingHorizontal = "FILL"
              progress.counterAxisSizingMode = "AUTO"
              progress.counterAxisAlignItems = "CENTER"
              progress.itemSpacing = 10
              progress.fills = []
              for (const [position, caption] of steps.entries()) {
                const stepItem = figma.createFrame()
                progress.appendChild(stepItem)
                stepItem.name = caption
                stepItem.layoutMode = "HORIZONTAL"
                stepItem.layoutSizingHorizontal = "FILL"
                stepItem.counterAxisSizingMode = "AUTO"
                stepItem.counterAxisAlignItems = "CENTER"
                stepItem.itemSpacing = 6
                stepItem.fills = []
                const badge = figma.createFrame()
                stepItem.appendChild(badge)
                badge.name = "Step marker"
                badge.layoutMode = "HORIZONTAL"
                badge.resize(24, 24)
                badge.primaryAxisAlignItems = badge.counterAxisAlignItems = "CENTER"
                badge.setBoundVariable("cornerRadius", vars.get("radius-control")!)
                badge.fills = [
                  paint(
                    position === index
                      ? "primary"
                      : position < index
                        ? "primary-light"
                        : "surface-100"
                  )
                ]
                if (position < index) {
                  placeIcon(badge, "Check", "primary-ink", 12)
                } else {
                  await label(
                    badge,
                    String(position + 1),
                    position === index ? "primary-on" : "fg-500",
                    body,
                    12
                  )
                }
                await label(stepItem, caption, position === index ? "fg" : "fg-500", body, 13)
              }
            }
            const fieldDefs: readonly (readonly [string, string])[] = wizard
              ? (
                  [
                    [["Workspace name", "TactUI Studio"]],
                    [
                      ["Plan", "Studio"],
                      ["Seats", "8"]
                    ],
                    [["Confirm workspace", "TactUI Studio · 8 seats"]]
                  ] as const
                )[index]
              : [
                  ["Workspace", "TactUI Studio"],
                  ["Email", "team@tact-ui.dev"],
                  ["Seats", "12"]
                ]
            for (const [fieldLabel, fieldValue] of fieldDefs) {
              const fieldWrap = figma.createFrame()
              node.appendChild(fieldWrap)
              fieldWrap.name = fieldLabel
              fieldWrap.layoutMode = "VERTICAL"
              fieldWrap.layoutSizingHorizontal = "FILL"
              fieldWrap.primaryAxisSizingMode = "AUTO"
              fieldWrap.itemSpacing = 6
              fieldWrap.fills = []
              await label(fieldWrap, fieldLabel, "fg", button, 13)
              const box = figma.createFrame()
              fieldWrap.appendChild(box)
              box.name = "Input"
              box.layoutMode = "HORIZONTAL"
              box.layoutSizingHorizontal = "FILL"
              box.resize(368, k.numbers["control-h-md"] ?? 38)
              box.counterAxisSizingMode = "FIXED"
              box.counterAxisAlignItems = "CENTER"
              box.paddingLeft = box.paddingRight = 12
              box.fills = [paint("field-bg")]
              box.strokes = [paint("field-border")]
              box.setBoundVariable("cornerRadius", vars.get("input-radius")!)
              await label(box, fieldValue, "fg", body, 13)
            }
            if (wizard) {
              const sep = figma.createRectangle()
              node.appendChild(sep)
              sep.name = "Footer divider"
              sep.resize(368, 1)
              sep.layoutSizingHorizontal = "FILL"
              sep.fills = [paint("border-100")]
            }
            const footer = figma.createFrame()
            node.appendChild(footer)
            footer.name = "Actions"
            footer.layoutMode = "HORIZONTAL"
            footer.layoutSizingHorizontal = "FILL"
            footer.counterAxisSizingMode = "AUTO"
            footer.primaryAxisAlignItems = wizard ? "SPACE_BETWEEN" : "MAX"
            footer.itemSpacing = 8
            footer.fills = []
            if (wizard) {
              const backBtn = figma.createFrame()
              footer.appendChild(backBtn)
              backBtn.name = "Back"
              backBtn.layoutMode = "HORIZONTAL"
              backBtn.primaryAxisSizingMode = "AUTO"
              backBtn.resize(72, k.numbers["control-h-sm"] ?? 34)
              backBtn.counterAxisSizingMode = "FIXED"
              backBtn.primaryAxisAlignItems = backBtn.counterAxisAlignItems = "CENTER"
              backBtn.paddingLeft = backBtn.paddingRight = 12
              backBtn.fills = [paint("surface")]
              backBtn.strokes = [paint("border-200")]
              backBtn.opacity = index === 0 ? 0.5 : 1
              backBtn.setBoundVariable("cornerRadius", vars.get("button-radius")!)
              await label(backBtn, "Back", "fg", button, 13)
            }
            const primaryBtn = figma.createFrame()
            footer.appendChild(primaryBtn)
            primaryBtn.name = wizard && index < steps.length - 1 ? "Next" : "Submit"
            primaryBtn.layoutMode = "HORIZONTAL"
            primaryBtn.primaryAxisSizingMode = "AUTO"
            primaryBtn.resize(92, k.numbers["control-h-sm"] ?? 34)
            primaryBtn.counterAxisSizingMode = "FIXED"
            primaryBtn.primaryAxisAlignItems = primaryBtn.counterAxisAlignItems = "CENTER"
            primaryBtn.paddingLeft = primaryBtn.paddingRight = 14
            primaryBtn.fills = [paint("primary")]
            primaryBtn.setBoundVariable("cornerRadius", vars.get("button-radius")!)
            await label(
              primaryBtn,
              wizard && index < steps.length - 1 ? "Next" : "Submit",
              "primary-on",
              button,
              13
            )
            next.push(primaryBtn)
          }
          node.x = wizard ? index * 424 : (index % 2) * 430
          node.y = wizard ? 0 : index > 1 ? Math.max(...nodes.map((other) => other.height)) + 32 : 0
          nodes.push(node)
        }
        const set = nodes.length === 1 ? nodes[0] : figma.combineAsVariants(nodes, root)
        set.name = kind
        if (wizard)
          for (const [index, action] of next.entries()) {
            const target = nodes[index + 1]
            if (target)
              await action.setReactionsAsync([
                {
                  trigger: { type: "ON_CLICK" },
                  actions: [
                    {
                      type: "NODE",
                      destinationId: target.id,
                      navigation: "CHANGE_TO",
                      transition: null,
                      preserveScrollPosition: false
                    }
                  ]
                }
              ])
          }
        masters.set(kind, nodes[0])
        panels.push({
          heading: await label(root, kind, "fg", heading, 22),
          content: set,
          width: set.width,
          height: set.height
        })
      }
    }
    if (plan) {
      for (const kind of ["TagsInput", "FieldArray", "SchemaForm", "EntityAvatar"]) {
        if (!include(kind)) continue
        const node = figma.createComponent()
        root.appendChild(node)
        node.name = kind
        const horizontal = kind === "TagsInput" || kind === "EntityAvatar"
        node.layoutMode = horizontal ? "HORIZONTAL" : "VERTICAL"
        node.primaryAxisSizingMode = node.counterAxisSizingMode = "AUTO"
        node.itemSpacing = 8
        node.fills = []
        if (horizontal) node.counterAxisAlignItems = "CENTER"
        const append = (key: string, value?: string) => {
          const instance = masters.get(key)?.createInstance()
          if (!instance) return
          node.appendChild(instance)
          instance.name = value ?? key
          instance.isExposedInstance = true
          if (value) {
            const property = Object.keys(instance.componentProperties).find((k) =>
              k.startsWith("Label#")
            )
            if (property) instance.setProperties({ [property]: value })
          }
          return instance
        }
        if (kind === "TagsInput") {
          node.resize(408, 60)
          node.primaryAxisSizingMode = "FIXED"
          node.counterAxisSizingMode = "AUTO"
          node.layoutWrap = "WRAP"
          node.counterAxisSpacing = 6
          node.paddingLeft = node.paddingRight = node.paddingTop = node.paddingBottom = 8
          node.fills = [paint("field-bg")]
          node.strokes = [paint("field-border")]
          node.setBoundVariable("cornerRadius", vars.get("input-radius")!)
          const group = append("TagGroup")
          if (group) group.resize(264, group.height)
          const input = await label(node, "Add a tag…", "fg-500")
          input.componentPropertyReferences = {
            characters: node.addComponentProperty("Placeholder", "TEXT", input.characters)
          }
        } else if (kind === "FieldArray" || kind === "SchemaForm") {
          node.resize(400, 100)
          node.counterAxisSizingMode = "FIXED"
          node.primaryAxisSizingMode = "AUTO"
          node.itemSpacing = 10
          if (kind === "FieldArray") {
            const header = figma.createFrame()
            node.appendChild(header)
            header.name = "Header"
            header.layoutMode = "HORIZONTAL"
            header.layoutSizingHorizontal = "FILL"
            header.counterAxisSizingMode = "AUTO"
            header.primaryAxisAlignItems = "SPACE_BETWEEN"
            header.counterAxisAlignItems = "CENTER"
            header.fills = []
            const titleText = await label(header, "Line items", "fg", button, 12)
            titleText.componentPropertyReferences = {
              characters: node.addComponentProperty("Label", "TEXT", "Line items")
            }
            await label(header, "2 / 6", "fg-500", body, 12)
            header.componentPropertyReferences = {
              visible: node.addComponentProperty("Show header", "BOOLEAN", true)
            }
            const reorderProp = node.addComponentProperty("Reorderable", "BOOLEAN", true)
            for (const [idx, itemText] of [
              "Design tokens audit · $480",
              "Component addon pack · $320"
            ].entries()) {
              const row = figma.createFrame()
              node.appendChild(row)
              row.name = "Item " + (idx + 1)
              row.layoutMode = "HORIZONTAL"
              row.layoutSizingHorizontal = "FILL"
              row.counterAxisSizingMode = "AUTO"
              row.counterAxisAlignItems = "CENTER"
              row.itemSpacing = 8
              row.paddingTop = row.paddingBottom = 10
              row.paddingLeft = row.paddingRight = 12
              row.fills = [paint("surface")]
              row.strokes = [paint("border-200")]
              row.setBoundVariable("cornerRadius", vars.get("radius-md")!)
              const slotText = await label(row, itemText, "fg", body, 13)
              slotText.layoutGrow = 1
              const reorderBtns = figma.createFrame()
              row.appendChild(reorderBtns)
              reorderBtns.name = "Reorder"
              reorderBtns.layoutMode = "HORIZONTAL"
              reorderBtns.primaryAxisSizingMode = reorderBtns.counterAxisSizingMode = "AUTO"
              reorderBtns.itemSpacing = 4
              reorderBtns.fills = []
              placeIcon(reorderBtns, "ChevronUp", "fg-500", 14)
              placeIcon(reorderBtns, "ChevronDown", "fg-500", 14)
              reorderBtns.componentPropertyReferences = { visible: reorderProp }
              placeIcon(row, "Trash2", "danger-ink", 14)
            }
            const addBtn = figma.createFrame()
            node.appendChild(addBtn)
            addBtn.name = "Add row"
            addBtn.layoutMode = "HORIZONTAL"
            addBtn.primaryAxisSizingMode = "AUTO"
            addBtn.resize(112, k.numbers["control-h-sm"] ?? 34)
            addBtn.counterAxisSizingMode = "FIXED"
            addBtn.counterAxisAlignItems = "CENTER"
            addBtn.itemSpacing = 6
            addBtn.paddingLeft = addBtn.paddingRight = 12
            addBtn.fills = [paint("surface")]
            addBtn.strokes = [paint("border-200")]
            addBtn.setBoundVariable("cornerRadius", vars.get("button-radius")!)
            placeIcon(addBtn, "Plus", "fg", 14)
            const addLabel = await label(addBtn, "Add row", "fg", button, 13)
            addLabel.componentPropertyReferences = {
              characters: node.addComponentProperty("Add label", "TEXT", "Add row")
            }
          } else {
            for (const [fieldLabel, fieldValue] of [
              ["Workspace name", "TactUI Studio"],
              ["Work email", "team@tact-ui.dev"]
            ]) {
              const fieldWrap = figma.createFrame()
              node.appendChild(fieldWrap)
              fieldWrap.name = fieldLabel
              fieldWrap.layoutMode = "VERTICAL"
              fieldWrap.layoutSizingHorizontal = "FILL"
              fieldWrap.primaryAxisSizingMode = "AUTO"
              fieldWrap.itemSpacing = 6
              fieldWrap.fills = []
              await label(fieldWrap, fieldLabel, "fg", button, 13)
              const box = figma.createFrame()
              fieldWrap.appendChild(box)
              box.name = "Input"
              box.layoutMode = "HORIZONTAL"
              box.layoutSizingHorizontal = "FILL"
              box.resize(368, k.numbers["control-h-md"] ?? 38)
              box.counterAxisSizingMode = "FIXED"
              box.counterAxisAlignItems = "CENTER"
              box.paddingLeft = box.paddingRight = 12
              box.fills = [paint("field-bg")]
              box.strokes = [paint("field-border")]
              box.setBoundVariable("cornerRadius", vars.get("input-radius")!)
              await label(box, fieldValue, "fg", body, 13)
            }
            const submit = figma.createFrame()
            node.appendChild(submit)
            submit.name = "Submit"
            submit.layoutMode = "HORIZONTAL"
            submit.primaryAxisSizingMode = "AUTO"
            submit.resize(96, k.numbers["control-h-md"] ?? 38)
            submit.counterAxisSizingMode = "FIXED"
            submit.primaryAxisAlignItems = submit.counterAxisAlignItems = "CENTER"
            submit.paddingLeft = submit.paddingRight = 16
            submit.fills = [paint("primary")]
            submit.setBoundVariable("cornerRadius", vars.get("button-radius")!)
            const submitText = await label(submit, "Submit", "primary-on", button, 13)
            submitText.componentPropertyReferences = {
              characters: node.addComponentProperty("Submit label", "TEXT", "Submit")
            }
          }
        } else {
          const avatar = append("Avatar")
          if (avatar) avatar.resize(40, 40)
          const copy = figma.createFrame()
          node.appendChild(copy)
          copy.name = "Entity details"
          copy.layoutMode = "VERTICAL"
          copy.counterAxisSizingMode = "AUTO"
          copy.itemSpacing = 2
          copy.fills = []
          const title = await label(copy, "Mira Reyes", "fg", button)
          title.componentPropertyReferences = {
            characters: node.addComponentProperty("Name", "TEXT", title.characters)
          }
          const detail = await label(copy, "Design team", "fg-500", body, 12)
          detail.componentPropertyReferences = {
            characters: node.addComponentProperty("Description", "TEXT", detail.characters)
          }
        }
        masters.set(kind, node)
        panels.push({
          heading: await label(root, kind, "fg", heading, 22),
          content: node,
          width: node.width,
          height: node.height
        })
      }
    }
    if (plan) {
      const mono =
        fonts.find(
          (entry) => entry.fontName.family === "Roboto Mono" && entry.fontName.style === "Regular"
        )?.fontName ?? symbol
      if (mono !== symbol) await figma.loadFontAsync(mono)
      const code = ["import { TactButton } from 'tact-ui'", "", "<TactButton>Continue</TactButton>"]
      const samples = {
        CodeBlock: { title: "App.vue", lines: code },
        CodeDiff: {
          title: "App.vue",
          lines: [
            "  <template>",
            "-   <button>Continue</button>",
            "+   <TactButton>Continue</TactButton>",
            "  </template>"
          ]
        },
        CodePreview: {
          title: "Vue",
          lines: ["<TactButton variant='solid'>", "  Continue", "</TactButton>"]
        },
        TerminalBlock: { title: "Terminal", lines: ["$ pnpm add tact-ui"] }
      }
      for (const [kind, sample] of Object.entries(samples)) {
        if (!include(kind)) continue
        const isTerminal = kind === "TerminalBlock"
        const node = figma.createComponent()
        root.appendChild(node)
        node.name = kind
        node.layoutMode = "VERTICAL"
        node.resize(452, 120)
        node.primaryAxisSizingMode = "AUTO"
        node.counterAxisSizingMode = "FIXED"
        node.fills = [paint("surface")]
        node.strokes = [paint("border-200")]
        node.clipsContent = true
        node.setBoundVariable("cornerRadius", vars.get("card-radius")!)
        const header = figma.createFrame()
        node.appendChild(header)
        header.name = "Header"
        header.layoutMode = "HORIZONTAL"
        header.layoutSizingHorizontal = "FILL"
        header.counterAxisSizingMode = "AUTO"
        header.counterAxisAlignItems = "CENTER"
        header.itemSpacing = 8
        header.paddingTop = header.paddingBottom = 8
        header.paddingLeft = header.paddingRight = 12
        header.fills = [paint("surface-50")]
        if (isTerminal) {
          const tabs = figma.createFrame()
          header.appendChild(tabs)
          tabs.name = "Package managers"
          tabs.layoutMode = "HORIZONTAL"
          tabs.primaryAxisSizingMode = tabs.counterAxisSizingMode = "AUTO"
          tabs.itemSpacing = 4
          tabs.fills = []
          tabs.layoutGrow = 1
          for (const [idx, pm] of ["pnpm", "npm", "yarn", "bun"].entries()) {
            const tab = figma.createFrame()
            tabs.appendChild(tab)
            tab.name = pm
            tab.layoutMode = "HORIZONTAL"
            tab.primaryAxisSizingMode = tab.counterAxisSizingMode = "AUTO"
            tab.paddingTop = tab.paddingBottom = 3
            tab.paddingLeft = tab.paddingRight = 8
            tab.fills = idx === 0 ? [paint("surface")] : []
            if (idx === 0) tab.strokes = [paint("border-200")]
            tab.setBoundVariable("cornerRadius", vars.get("radius-sm")!)
            await label(tab, pm, idx === 0 ? "fg" : "fg-500", idx === 0 ? button : body, 11)
          }
        } else {
          const title = await label(header, sample.title.toLowerCase(), "fg-500", mono, 12)
          title.layoutGrow = 1
          title.componentPropertyReferences = {
            characters: node.addComponentProperty("Filename", "TEXT", title.characters)
          }
          if (kind === "CodeDiff") await label(header, "+1  -1", "fg-500", mono, 11)
        }
        const copyWrap = figma.createFrame()
        header.appendChild(copyWrap)
        copyWrap.name = "Copy"
        copyWrap.layoutMode = "HORIZONTAL"
        copyWrap.primaryAxisSizingMode = copyWrap.counterAxisSizingMode = "AUTO"
        copyWrap.paddingTop =
          copyWrap.paddingBottom =
          copyWrap.paddingLeft =
          copyWrap.paddingRight =
            4
        copyWrap.fills = []
        placeIcon(copyWrap, "Copy", "fg-500", 14)
        copyWrap.componentPropertyReferences = {
          visible: node.addComponentProperty("Show copy", "BOOLEAN", true)
        }
        const headerSep = figma.createRectangle()
        node.appendChild(headerSep)
        headerSep.name = "Divider"
        headerSep.resize(452, 1)
        headerSep.layoutSizingHorizontal = "FILL"
        headerSep.fills = [paint("border-200")]
        const codeBody = figma.createFrame()
        node.appendChild(codeBody)
        codeBody.name = "Code"
        codeBody.layoutMode = "VERTICAL"
        codeBody.layoutSizingHorizontal = "FILL"
        codeBody.primaryAxisSizingMode = "AUTO"
        codeBody.paddingTop = codeBody.paddingBottom = isTerminal ? 8 : 10
        codeBody.fills = []
        const lineNumbersProp = !isTerminal
          ? node.addComponentProperty("Show line numbers", "BOOLEAN", true)
          : undefined
        for (const [index, value] of sample.lines.entries()) {
          const add = kind === "CodeDiff" && value.startsWith("+")
          const remove = kind === "CodeDiff" && value.startsWith("-")
          const highlighted = kind === "CodeBlock" && index === 0
          const row = figma.createFrame()
          codeBody.appendChild(row)
          row.name = "Line " + (index + 1)
          row.layoutMode = "HORIZONTAL"
          row.layoutSizingHorizontal = "FILL"
          row.counterAxisSizingMode = "AUTO"
          row.itemSpacing = 12
          row.paddingLeft = highlighted ? 10 : 12
          row.paddingRight = 12
          row.paddingTop = row.paddingBottom = isTerminal ? 6 : 4
          row.fills = add
            ? [paint("success-light")]
            : remove
              ? [paint("danger-light")]
              : highlighted
                ? [paint("primary-light")]
                : []
          if (highlighted) {
            row.strokes = [paint("primary")]
            row.strokeLeftWeight = 2
            row.strokeTopWeight = row.strokeRightWeight = row.strokeBottomWeight = 0
          }
          if (lineNumbersProp) {
            const num = await label(row, String(index + 1), "fg-500", mono, 12)
            num.componentPropertyReferences = { visible: lineNumbersProp }
          }
          const line = await label(
            row,
            value || " ",
            add ? "success-ink" : remove ? "danger-ink" : "fg",
            mono,
            12
          )
          line.layoutGrow = 1
          line.textAutoResize = "HEIGHT"
          line.componentPropertyReferences = {
            characters: node.addComponentProperty("Line " + (index + 1), "TEXT", line.characters)
          }
        }
        masters.set(kind, node)
        panels.push({
          heading: await label(root, kind, "fg", heading, 22),
          content: node,
          width: node.width,
          height: node.height
        })
      }
    }
    if (plan) {
      for (const kind of ["Prose", "RichEditor", "ActivityFeed", "StatusPage"]) {
        if (!include(kind)) continue
        const editor = kind === "RichEditor"
        const feed = kind === "ActivityFeed"
        const status = kind === "StatusPage"
        const node = figma.createComponent()
        root.appendChild(node)
        node.name = kind
        node.layoutMode = "VERTICAL"
        node.resize(status ? 480 : 416, 100)
        node.counterAxisSizingMode = "FIXED"
        node.primaryAxisSizingMode = "AUTO"
        node.counterAxisAlignItems = status ? "CENTER" : "MIN"
        node.itemSpacing = 12
        node.fills = editor || status ? [paint("surface")] : []
        if (editor || status) {
          node.strokes = [paint("border-200")]
          node.setBoundVariable("cornerRadius", vars.get("card-radius")!)
          node.paddingLeft =
            node.paddingRight =
            node.paddingTop =
            node.paddingBottom =
              status ? 32 : 16
        }
        const text = async (
          parent: FrameNode | ComponentNode,
          key: string,
          value: string,
          ink = "fg",
          size = 14,
          bold = false
        ) => {
          const line = await label(parent, value, ink, bold ? heading : body, size)
          line.layoutSizingHorizontal = "FILL"
          line.textAutoResize = "HEIGHT"
          if (status) line.textAlignHorizontal = "CENTER"
          line.componentPropertyReferences = {
            characters: node.addComponentProperty(key, "TEXT", value)
          }
          return line
        }
        if (feed) {
          await text(node, "Title", "Activity", "fg", 18, true)
          for (const [index, [event, time]] of [
            ["Published the design library", "Today at 10:24"],
            ["Updated project permissions", "Yesterday"],
            ["Added a new team member", "Monday"]
          ].entries()) {
            const row = figma.createFrame()
            node.appendChild(row)
            row.name = "Event " + (index + 1)
            row.layoutMode = "HORIZONTAL"
            row.layoutSizingHorizontal = "FILL"
            row.counterAxisSizingMode = "AUTO"
            row.itemSpacing = 10
            row.fills = []
            const dot = figma.createEllipse()
            row.appendChild(dot)
            dot.name = "Event marker"
            dot.resize(8, 8)
            dot.fills = [paint("primary")]
            const detail = figma.createFrame()
            row.appendChild(detail)
            detail.name = "Event details"
            detail.layoutMode = "VERTICAL"
            detail.layoutSizingHorizontal = "FILL"
            detail.primaryAxisSizingMode = "AUTO"
            detail.itemSpacing = 3
            detail.fills = []
            await text(detail, "Event " + (index + 1), event)
            await text(detail, "Timestamp " + (index + 1), time, "fg-500", 12)
          }
        } else if (status) {
          await text(node, "Code", "404", "primary-ink", 48, true)
          await text(node, "Title", "Page not found", "fg", 24, true)
          await text(node, "Description", "The page may have moved or been removed.", "fg-500")
          const action = masters.get("Button")?.createInstance()
          if (action) {
            node.appendChild(action)
            action.isExposedInstance = true
            const property = Object.keys(action.componentProperties).find((key) =>
              key.startsWith("Label#")
            )
            if (property) action.setProperties({ [property]: "Back to home" })
          }
        } else if (editor) {
          node.resize(520, 100)
          node.paddingLeft = node.paddingRight = node.paddingTop = node.paddingBottom = 0
          node.itemSpacing = 0
          node.clipsContent = true
          const bar = figma.createFrame()
          node.appendChild(bar)
          bar.name = "Toolbar"
          bar.layoutMode = "HORIZONTAL"
          bar.layoutSizingHorizontal = "FILL"
          bar.counterAxisSizingMode = "AUTO"
          bar.counterAxisAlignItems = "CENTER"
          bar.primaryAxisAlignItems = "SPACE_BETWEEN"
          bar.paddingTop = bar.paddingBottom = 8
          bar.paddingLeft = bar.paddingRight = 12
          bar.fills = [paint("surface-50")]
          const tools = figma.createFrame()
          bar.appendChild(tools)
          tools.name = "Format actions"
          tools.layoutMode = "HORIZONTAL"
          tools.primaryAxisSizingMode = tools.counterAxisSizingMode = "AUTO"
          tools.counterAxisAlignItems = "CENTER"
          tools.itemSpacing = 4
          tools.fills = []
          for (const [idx, fmt] of ["H2", "B", "I", "U", "S", "</>", "“”"].entries()) {
            const btn = figma.createFrame()
            tools.appendChild(btn)
            btn.name = fmt
            btn.layoutMode = "HORIZONTAL"
            btn.resize(26, 26)
            btn.primaryAxisAlignItems = btn.counterAxisAlignItems = "CENTER"
            btn.fills = idx === 1 ? [paint("primary-light")] : []
            btn.setBoundVariable("cornerRadius", vars.get("radius-sm")!)
            await label(btn, fmt, idx === 1 ? "primary-ink" : "fg-500", button, 11)
          }
          const modeSwitch = figma.createFrame()
          bar.appendChild(modeSwitch)
          modeSwitch.name = "Mode switch"
          modeSwitch.layoutMode = "HORIZONTAL"
          modeSwitch.primaryAxisSizingMode = modeSwitch.counterAxisSizingMode = "AUTO"
          modeSwitch.paddingTop =
            modeSwitch.paddingBottom =
            modeSwitch.paddingLeft =
            modeSwitch.paddingRight =
              2
          modeSwitch.itemSpacing = 2
          modeSwitch.fills = [paint("surface-100")]
          modeSwitch.setBoundVariable("cornerRadius", vars.get("radius-sm")!)
          for (const [idx, modeName] of ["Rich", "Markdown", "Preview"].entries()) {
            const tab = figma.createFrame()
            modeSwitch.appendChild(tab)
            tab.name = modeName
            tab.layoutMode = "HORIZONTAL"
            tab.primaryAxisSizingMode = tab.counterAxisSizingMode = "AUTO"
            tab.paddingTop = tab.paddingBottom = 3
            tab.paddingLeft = tab.paddingRight = 8
            tab.fills = idx === 0 ? [paint("surface")] : []
            tab.setBoundVariable("cornerRadius", vars.get("radius-xs")!)
            await label(tab, modeName, idx === 0 ? "fg" : "fg-500", idx === 0 ? button : body, 11)
          }
          modeSwitch.componentPropertyReferences = {
            visible: node.addComponentProperty("Show mode switch", "BOOLEAN", true)
          }
          const topSep = figma.createRectangle()
          node.appendChild(topSep)
          topSep.name = "Divider"
          topSep.resize(520, 1)
          topSep.layoutSizingHorizontal = "FILL"
          topSep.fills = [paint("border-100")]
          const bodyArea = figma.createFrame()
          node.appendChild(bodyArea)
          bodyArea.name = "Content"
          bodyArea.layoutMode = "VERTICAL"
          bodyArea.layoutSizingHorizontal = "FILL"
          bodyArea.primaryAxisSizingMode = "AUTO"
          bodyArea.paddingTop = bodyArea.paddingBottom = 14
          bodyArea.paddingLeft = bodyArea.paddingRight = 16
          bodyArea.itemSpacing = 10
          bodyArea.fills = []
          await text(bodyArea, "Heading", "Release notes", "fg", 18, true)
          await text(
            bodyArea,
            "Body",
            "Select any text to open formatting controls, or type / for block commands.",
            "fg"
          )
          const footerSep = figma.createRectangle()
          node.appendChild(footerSep)
          footerSep.name = "Footer divider"
          footerSep.resize(520, 1)
          footerSep.layoutSizingHorizontal = "FILL"
          footerSep.fills = [paint("border-100")]
          const footer = figma.createFrame()
          node.appendChild(footer)
          footer.name = "Status bar"
          footer.layoutMode = "HORIZONTAL"
          footer.layoutSizingHorizontal = "FILL"
          footer.counterAxisSizingMode = "AUTO"
          footer.primaryAxisAlignItems = "SPACE_BETWEEN"
          footer.paddingTop = footer.paddingBottom = 6
          footer.paddingLeft = footer.paddingRight = 12
          footer.fills = [paint("surface-50")]
          await label(footer, "14 words · 86 characters", "fg-500", body, 11)
          await label(footer, "Rich mode", "fg-500", body, 11)
          const wordCountProp = node.addComponentProperty("Show word count", "BOOLEAN", true)
          footer.componentPropertyReferences = { visible: wordCountProp }
          footerSep.componentPropertyReferences = { visible: wordCountProp }
        } else {
          await text(node, "Title", "Release notes", "fg", 24, true)
          await text(
            node,
            "Paragraph",
            "The latest release includes a refreshed component library and updated theme tokens.",
            "fg"
          )
          await text(node, "Subheading", "What changed", "fg", 18, true)
          await text(
            node,
            "List",
            "• Improved keyboard navigation\n• Updated component examples\n• Expanded theme support",
            "fg"
          )
          await text(node, "Quote", "“Consistency helps teams move faster.”", "fg-500", 14)
        }
        masters.set(kind, node)
        panels.push({
          heading: await label(root, kind, "fg", heading, 22),
          content: node,
          width: node.width,
          height: node.height
        })
      }
    }
    if (plan) {
      for (const kind of ["DataGrid", "KanbanBoard", "Scheduler"]) {
        if (!include(kind)) continue
        const node = figma.createComponent()
        root.appendChild(node)
        node.name = kind
        node.layoutMode = "VERTICAL"
        node.counterAxisSizingMode = "AUTO"
        node.itemSpacing = 12
        node.fills = []
        const layout = (
          parent: FrameNode | ComponentNode,
          name: string,
          direction: "HORIZONTAL" | "VERTICAL"
        ) => {
          const frame = figma.createFrame()
          parent.appendChild(frame)
          frame.name = name
          frame.layoutMode = direction
          frame.primaryAxisSizingMode = frame.counterAxisSizingMode = "AUTO"
          frame.itemSpacing = 8
          frame.fills = []
          return frame
        }
        const editable = async (
          parent: FrameNode | ComponentNode,
          key: string,
          value: string,
          ink = "fg",
          size = 14
        ) => {
          const text = await label(parent, value, ink, size > 14 ? heading : body, size)
          text.componentPropertyReferences = {
            characters: node.addComponentProperty(key, "TEXT", value)
          }
          return text
        }
        if (kind === "DataGrid") {
          node.resize(620, 100)
          node.counterAxisSizingMode = "FIXED"
          node.primaryAxisSizingMode = "AUTO"
          const toolbar = layout(node, "Toolbar", "HORIZONTAL")
          toolbar.layoutSizingHorizontal = "FILL"
          toolbar.primaryAxisAlignItems = "SPACE_BETWEEN"
          toolbar.counterAxisAlignItems = "CENTER"
          const searchBox = layout(toolbar, "Search", "HORIZONTAL")
          searchBox.resize(220, k.numbers["control-h-sm"] ?? 34)
          searchBox.primaryAxisSizingMode = searchBox.counterAxisSizingMode = "FIXED"
          searchBox.counterAxisAlignItems = "CENTER"
          searchBox.paddingLeft = searchBox.paddingRight = 10
          searchBox.fills = [paint("field-bg")]
          searchBox.strokes = [paint("field-border")]
          searchBox.setBoundVariable("cornerRadius", vars.get("input-radius")!)
          placeIcon(searchBox, "Search", "fg-500", 14)
          await label(searchBox, "Search…", "fg-500", body, 13)
          const rightTools = layout(toolbar, "Actions", "HORIZONTAL")
          rightTools.counterAxisAlignItems = "CENTER"
          for (const [btnLabel, iconName] of [
            ["Columns", "SlidersHorizontal"],
            ["Export CSV", "Upload"]
          ] as const) {
            const btn = layout(rightTools, btnLabel, "HORIZONTAL")
            btn.resize(84, k.numbers["control-h-sm"] ?? 34)
            btn.primaryAxisSizingMode = "AUTO"
            btn.counterAxisSizingMode = "FIXED"
            btn.counterAxisAlignItems = "CENTER"
            btn.paddingLeft = btn.paddingRight = 10
            btn.itemSpacing = 6
            btn.fills = [paint("surface")]
            btn.strokes = [paint("border-200")]
            btn.setBoundVariable("cornerRadius", vars.get("button-radius")!)
            placeIcon(btn, iconName, "fg-500", 13)
            await label(btn, btnLabel, "fg", button, 12)
          }
          toolbar.componentPropertyReferences = {
            visible: node.addComponentProperty("Show toolbar", "BOOLEAN", true)
          }
          const tableCard = layout(node, "Grid", "VERTICAL")
          tableCard.layoutSizingHorizontal = "FILL"
          tableCard.primaryAxisSizingMode = "AUTO"
          tableCard.itemSpacing = 0
          tableCard.fills = [paint("surface")]
          tableCard.strokes = [paint("border-200")]
          tableCard.clipsContent = true
          tableCard.setBoundVariable("cornerRadius", vars.get("card-radius")!)
          const headers = ["Name", "Role", "Department", "Status"]
          const rowsData: readonly [string, string, string, string, boolean][] = [
            ["Maya Lin", "Design Lead", "Design", "Active", true],
            ["Leo Park", "Frontend", "Engineering", "Active", false],
            ["Nora Berg", "Product", "Product", "Review", false],
            ["Sam Rivera", "QA", "Quality", "Active", false]
          ]
          const makeCheck = (parent: FrameNode, checked: boolean) => {
            const box = figma.createFrame()
            parent.appendChild(box)
            box.name = "Checkbox"
            box.layoutMode = "HORIZONTAL"
            box.resize(16, 16)
            box.primaryAxisAlignItems = box.counterAxisAlignItems = "CENTER"
            box.fills = [paint(checked ? "primary" : "surface")]
            box.strokes = [paint(checked ? "primary" : "border-300")]
            box.setBoundVariable("cornerRadius", vars.get("radius-xs")!)
            if (checked) placeIcon(box, "Check", "primary-on", 11)
          }
          const headRow = layout(tableCard, "Header", "HORIZONTAL")
          headRow.layoutSizingHorizontal = "FILL"
          headRow.counterAxisSizingMode = "AUTO"
          headRow.counterAxisAlignItems = "CENTER"
          headRow.paddingTop = headRow.paddingBottom = 10
          headRow.paddingLeft = headRow.paddingRight = 12
          headRow.itemSpacing = 12
          headRow.fills = [paint("surface-50")]
          makeCheck(headRow, false)
          for (const colTitle of headers) {
            const cell = layout(headRow, colTitle, "HORIZONTAL")
            cell.layoutGrow = 1
            cell.counterAxisAlignItems = "CENTER"
            cell.itemSpacing = 4
            await label(cell, colTitle, "fg-500", button, 12)
            placeIcon(cell, "ArrowUpDown", "fg-500", 11)
          }
          for (const [rIdx, [person, role, dept, statusLabel, checked]] of rowsData.entries()) {
            const sep = figma.createRectangle()
            tableCard.appendChild(sep)
            sep.name = "Divider"
            sep.resize(620, 1)
            sep.layoutSizingHorizontal = "FILL"
            sep.fills = [paint("border-100")]
            const tr = layout(tableCard, "Row " + (rIdx + 1), "HORIZONTAL")
            tr.layoutSizingHorizontal = "FILL"
            tr.counterAxisSizingMode = "AUTO"
            tr.counterAxisAlignItems = "CENTER"
            tr.paddingTop = tr.paddingBottom = 10
            tr.paddingLeft = tr.paddingRight = 12
            tr.itemSpacing = 12
            tr.fills = checked ? [paint("primary-light")] : []
            makeCheck(tr, checked)
            for (const [cIdx, val] of [person, role, dept].entries()) {
              const t = await label(
                tr,
                val,
                cIdx === 0 ? "fg" : "fg-500",
                cIdx === 0 ? button : body,
                13
              )
              t.layoutGrow = 1
            }
            const statusWrap = layout(tr, "Status", "HORIZONTAL")
            statusWrap.layoutGrow = 1
            const pill = layout(statusWrap, statusLabel, "HORIZONTAL")
            pill.paddingTop = pill.paddingBottom = 2
            pill.paddingLeft = pill.paddingRight = 8
            pill.fills = [paint(statusLabel === "Active" ? "success-light" : "warning-light")]
            pill.setBoundVariable("cornerRadius", vars.get("radius-control")!)
            await label(
              pill,
              statusLabel,
              statusLabel === "Active" ? "success-ink" : "warning-ink",
              button,
              11
            )
          }
          const pagSep = figma.createRectangle()
          tableCard.appendChild(pagSep)
          pagSep.name = "Footer divider"
          pagSep.resize(620, 1)
          pagSep.layoutSizingHorizontal = "FILL"
          pagSep.fills = [paint("border-100")]
          const pag = layout(tableCard, "Pagination", "HORIZONTAL")
          pag.layoutSizingHorizontal = "FILL"
          pag.primaryAxisAlignItems = "SPACE_BETWEEN"
          pag.counterAxisAlignItems = "CENTER"
          pag.paddingTop = pag.paddingBottom = 10
          pag.paddingLeft = pag.paddingRight = 12
          await label(pag, "Showing 1–4 of 24", "fg-500", body, 12)
          const navBtns = layout(pag, "Pages", "HORIZONTAL")
          navBtns.itemSpacing = 4
          for (const [idx, pageLabel] of ["‹", "1", "2", "3", "›"].entries()) {
            const pBtn = layout(navBtns, pageLabel, "HORIZONTAL")
            pBtn.resize(28, 28)
            pBtn.primaryAxisSizingMode = pBtn.counterAxisSizingMode = "FIXED"
            pBtn.primaryAxisAlignItems = pBtn.counterAxisAlignItems = "CENTER"
            pBtn.fills = idx === 1 ? [paint("primary")] : [paint("surface-100")]
            pBtn.setBoundVariable("cornerRadius", vars.get("button-radius")!)
            await label(pBtn, pageLabel, idx === 1 ? "primary-on" : "fg", button, 12)
          }
          const pagProp = node.addComponentProperty("Show pagination", "BOOLEAN", true)
          pag.componentPropertyReferences = { visible: pagProp }
          pagSep.componentPropertyReferences = { visible: pagProp }
        } else if (kind === "KanbanBoard") {
          const toolbar = layout(node, "Toolbar", "HORIZONTAL")
          toolbar.layoutSizingHorizontal = "FILL"
          toolbar.primaryAxisAlignItems = "SPACE_BETWEEN"
          toolbar.counterAxisAlignItems = "CENTER"
          const searchBox = layout(toolbar, "Filter", "HORIZONTAL")
          searchBox.resize(200, k.numbers["control-h-sm"] ?? 34)
          searchBox.primaryAxisSizingMode = searchBox.counterAxisSizingMode = "FIXED"
          searchBox.counterAxisAlignItems = "CENTER"
          searchBox.paddingLeft = searchBox.paddingRight = 10
          searchBox.fills = [paint("field-bg")]
          searchBox.strokes = [paint("field-border")]
          searchBox.setBoundVariable("cornerRadius", vars.get("input-radius")!)
          placeIcon(searchBox, "Search", "fg-500", 14)
          await label(searchBox, "Filter cards…", "fg-500", body, 13)
          const addColBtn = layout(toolbar, "Add column", "HORIZONTAL")
          addColBtn.resize(108, k.numbers["control-h-sm"] ?? 34)
          addColBtn.primaryAxisSizingMode = "AUTO"
          addColBtn.counterAxisSizingMode = "FIXED"
          addColBtn.counterAxisAlignItems = "CENTER"
          addColBtn.paddingLeft = addColBtn.paddingRight = 10
          addColBtn.itemSpacing = 6
          addColBtn.fills = [paint("surface")]
          addColBtn.strokes = [paint("border-200")]
          addColBtn.setBoundVariable("cornerRadius", vars.get("button-radius")!)
          placeIcon(addColBtn, "Plus", "fg", 13)
          await label(addColBtn, "Add column", "fg", button, 12)
          toolbar.componentPropertyReferences = {
            visible: node.addComponentProperty("Show toolbar", "BOOLEAN", true)
          }
          const showAddProp = node.addComponentProperty("Show add button", "BOOLEAN", true)
          const columns = layout(node, "Columns", "HORIZONTAL")
          columns.counterAxisAlignItems = "MIN"
          columns.itemSpacing = 12
          const groups = [
            [
              "Backlog",
              "fg-500",
              [
                ["Audit components", "Medium", "UI", "ML"],
                ["Write release notes", "Low", "Docs", "NB"]
              ]
            ],
            [
              "In progress",
              "primary",
              [
                ["Review typography", "High", "Tokens", "LP"],
                ["Update tokens", "Medium", "Figma", "SR"]
              ]
            ],
            ["Done", "success", [["Publish preview", "Low", "Release", "ML"]]]
          ] as const
          for (const [index, [title, dotTone, tasks]] of groups.entries()) {
            const lane = layout(columns, title, "VERTICAL")
            lane.resize(210, 100)
            lane.counterAxisSizingMode = "FIXED"
            lane.primaryAxisSizingMode = "AUTO"
            lane.paddingLeft = lane.paddingRight = lane.paddingTop = lane.paddingBottom = 10
            lane.itemSpacing = 8
            lane.fills = [paint("surface-100")]
            lane.strokes = [paint("border-100")]
            lane.setBoundVariable("cornerRadius", vars.get("card-radius")!)
            const laneHead = layout(lane, "Header", "HORIZONTAL")
            laneHead.layoutSizingHorizontal = "FILL"
            laneHead.counterAxisAlignItems = "CENTER"
            laneHead.itemSpacing = 6
            const dot = figma.createEllipse()
            laneHead.appendChild(dot)
            dot.name = "Indicator"
            dot.resize(8, 8)
            dot.fills = [paint(dotTone)]
            const colTitle = await editable(laneHead, "Column " + (index + 1), title, "fg", 13)
            colTitle.layoutGrow = 1
            const countPill = layout(laneHead, "Count", "HORIZONTAL")
            countPill.paddingTop = countPill.paddingBottom = 1
            countPill.paddingLeft = countPill.paddingRight = 6
            countPill.fills = [paint("surface")]
            countPill.setBoundVariable("cornerRadius", vars.get("radius-control")!)
            await label(countPill, String(tasks.length), "fg-500", body, 11)
            for (const [position, [task, priority, tag, initials]] of tasks.entries()) {
              const card = layout(lane, task, "VERTICAL")
              card.layoutSizingHorizontal = "FILL"
              card.primaryAxisSizingMode = "AUTO"
              card.paddingLeft = card.paddingRight = card.paddingTop = card.paddingBottom = 10
              card.itemSpacing = 8
              card.fills = [paint("surface")]
              card.strokes = [paint("border-200")]
              card.setBoundVariable("cornerRadius", vars.get("radius-md")!)
              const text = await editable(
                card,
                "Task " + (index + 1) + "." + (position + 1),
                task,
                "fg",
                13
              )
              text.layoutSizingHorizontal = "FILL"
              text.textAutoResize = "HEIGHT"
              const meta = layout(card, "Meta", "HORIZONTAL")
              meta.layoutSizingHorizontal = "FILL"
              meta.primaryAxisAlignItems = "SPACE_BETWEEN"
              meta.counterAxisAlignItems = "CENTER"
              const badges = layout(meta, "Tags", "HORIZONTAL")
              badges.itemSpacing = 4
              const prioTone =
                priority === "High" ? "danger" : priority === "Medium" ? "warning" : "neutral"
              const prioPill = layout(badges, priority, "HORIZONTAL")
              prioPill.paddingTop = prioPill.paddingBottom = 2
              prioPill.paddingLeft = prioPill.paddingRight = 6
              prioPill.fills = [
                paint(
                  prioTone === "danger"
                    ? "danger-light"
                    : prioTone === "warning"
                      ? "warning-light"
                      : "surface-100"
                )
              ]
              prioPill.setBoundVariable("cornerRadius", vars.get("radius-control")!)
              await label(
                prioPill,
                priority,
                prioTone === "danger"
                  ? "danger-ink"
                  : prioTone === "warning"
                    ? "warning-ink"
                    : "fg-500",
                button,
                10
              )
              const tagPill = layout(badges, tag, "HORIZONTAL")
              tagPill.paddingTop = tagPill.paddingBottom = 2
              tagPill.paddingLeft = tagPill.paddingRight = 6
              tagPill.fills = [paint("surface-100")]
              tagPill.setBoundVariable("cornerRadius", vars.get("radius-control")!)
              await label(tagPill, tag, "fg-500", body, 10)
              const av = figma.createFrame()
              meta.appendChild(av)
              av.name = initials
              av.layoutMode = "HORIZONTAL"
              av.resize(20, 20)
              av.primaryAxisAlignItems = av.counterAxisAlignItems = "CENTER"
              av.fills = [paint("primary-light")]
              av.setBoundVariable("cornerRadius", vars.get("radius-control")!)
              await label(av, initials, "primary-ink", button, 9)
            }
            const addCard = layout(lane, "Add card", "HORIZONTAL")
            addCard.layoutSizingHorizontal = "FILL"
            addCard.counterAxisAlignItems = "CENTER"
            addCard.paddingTop = addCard.paddingBottom = 6
            addCard.paddingLeft = addCard.paddingRight = 8
            addCard.itemSpacing = 6
            placeIcon(addCard, "Plus", "fg-500", 13)
            await label(addCard, "Add card", "fg-500", button, 12)
            addCard.componentPropertyReferences = { visible: showAddProp }
          }
        } else {
          node.resize(660, 100)
          node.counterAxisSizingMode = "FIXED"
          node.primaryAxisSizingMode = "AUTO"
          node.itemSpacing = 0
          node.fills = [paint("surface")]
          node.strokes = [paint("border-200")]
          node.clipsContent = true
          node.setBoundVariable("cornerRadius", vars.get("card-radius")!)
          const topBar = layout(node, "Toolbar", "HORIZONTAL")
          topBar.layoutSizingHorizontal = "FILL"
          topBar.primaryAxisAlignItems = "SPACE_BETWEEN"
          topBar.counterAxisAlignItems = "CENTER"
          topBar.paddingTop = topBar.paddingBottom = 10
          topBar.paddingLeft = topBar.paddingRight = 12
          topBar.fills = [paint("surface-50")]
          const navLeft = layout(topBar, "Navigation", "HORIZONTAL")
          navLeft.counterAxisAlignItems = "CENTER"
          navLeft.itemSpacing = 6
          for (const navItem of ["‹", "Today", "›"]) {
            const b = layout(navLeft, navItem, "HORIZONTAL")
            b.resize(navItem === "Today" ? 56 : 28, 28)
            b.primaryAxisSizingMode = navItem === "Today" ? "AUTO" : "FIXED"
            b.counterAxisSizingMode = "FIXED"
            b.primaryAxisAlignItems = b.counterAxisAlignItems = "CENTER"
            if (navItem === "Today") b.paddingLeft = b.paddingRight = 10
            b.fills = [paint("surface")]
            b.strokes = [paint("border-200")]
            b.setBoundVariable("cornerRadius", vars.get("button-radius")!)
            if (navItem === "‹") placeIcon(b, "ChevronLeft", "fg", 14)
            else if (navItem === "›") placeIcon(b, "ChevronRight", "fg", 14)
            else await label(b, navItem, "fg", button, 12)
          }
          await editable(navLeft, "Period", "Aug 10 – 14, 2026", "fg", 14)
          const navRight = layout(topBar, "Views", "HORIZONTAL")
          navRight.counterAxisAlignItems = "CENTER"
          navRight.itemSpacing = 8
          const viewStrip = layout(navRight, "View switcher", "HORIZONTAL")
          viewStrip.paddingTop =
            viewStrip.paddingBottom =
            viewStrip.paddingLeft =
            viewStrip.paddingRight =
              2
          viewStrip.itemSpacing = 2
          viewStrip.fills = [paint("surface-100")]
          viewStrip.setBoundVariable("cornerRadius", vars.get("radius-sm")!)
          for (const [idx, vName] of ["Week", "Day", "Month", "Timeline", "Agenda"].entries()) {
            const vt = layout(viewStrip, vName, "HORIZONTAL")
            vt.paddingTop = vt.paddingBottom = 4
            vt.paddingLeft = vt.paddingRight = 8
            vt.fills = idx === 0 ? [paint("surface")] : []
            vt.setBoundVariable("cornerRadius", vars.get("radius-xs")!)
            await label(vt, vName, idx === 0 ? "fg" : "fg-500", idx === 0 ? button : body, 11)
          }
          const addEventBtn = layout(navRight, "Add event", "HORIZONTAL")
          addEventBtn.resize(68, 28)
          addEventBtn.primaryAxisSizingMode = "AUTO"
          addEventBtn.counterAxisSizingMode = "FIXED"
          addEventBtn.counterAxisAlignItems = "CENTER"
          addEventBtn.paddingLeft = addEventBtn.paddingRight = 10
          addEventBtn.itemSpacing = 4
          addEventBtn.fills = [paint("primary")]
          addEventBtn.setBoundVariable("cornerRadius", vars.get("button-radius")!)
          placeIcon(addEventBtn, "Plus", "primary-on", 12)
          await label(addEventBtn, "Add", "primary-on", button, 12)
          addEventBtn.componentPropertyReferences = {
            visible: node.addComponentProperty("Show add button", "BOOLEAN", true)
          }
          const barSep = figma.createRectangle()
          node.appendChild(barSep)
          barSep.name = "Divider"
          barSep.resize(660, 1)
          barSep.layoutSizingHorizontal = "FILL"
          barSep.fills = [paint("border-100")]
          const bodyGrid = layout(node, "Week grid", "HORIZONTAL")
          bodyGrid.layoutSizingHorizontal = "FILL"
          bodyGrid.counterAxisAlignItems = "MIN"
          bodyGrid.itemSpacing = 0
          const gutter = layout(bodyGrid, "Hours", "VERTICAL")
          gutter.resize(52, 200)
          gutter.counterAxisSizingMode = "FIXED"
          gutter.primaryAxisSizingMode = "AUTO"
          gutter.paddingTop = 34
          gutter.paddingLeft = gutter.paddingRight = 8
          gutter.itemSpacing = 26
          for (const hr of ["08:00", "09:00", "10:00", "11:00", "12:00"]) {
            await label(gutter, hr, "fg-500", body, 10)
          }
          const daysRow = layout(bodyGrid, "Days", "HORIZONTAL")
          daysRow.layoutGrow = 1
          daysRow.counterAxisAlignItems = "MIN"
          daysRow.itemSpacing = 0
          for (const [index, day] of ["Mon 10", "Tue 11", "Wed 12", "Thu 13", "Fri 14"].entries()) {
            const colSep = figma.createRectangle()
            daysRow.appendChild(colSep)
            colSep.name = "Col divider"
            colSep.resize(1, 210)
            colSep.fills = [paint("border-100")]
            const column = layout(daysRow, day, "VERTICAL")
            column.layoutGrow = 1
            column.resize(120, 210)
            column.primaryAxisSizingMode = "FIXED"
            column.paddingTop = column.paddingBottom = column.paddingLeft = column.paddingRight = 8
            column.itemSpacing = 8
            await label(column, day, index === 2 ? "primary-ink" : "fg", button, 12)
            if (index === 2) {
              const nowLine = figma.createRectangle()
              column.appendChild(nowLine)
              nowLine.name = "Now indicator"
              nowLine.resize(104, 2)
              nowLine.layoutSizingHorizontal = "FILL"
              nowLine.fills = [paint("danger")]
              nowLine.componentPropertyReferences = {
                visible: node.addComponentProperty("Show now indicator", "BOOLEAN", true)
              }
            }
            if (index % 2 === 1) continue
            const slot = layout(column, "Scheduled event", "VERTICAL")
            slot.layoutSizingHorizontal = "FILL"
            slot.primaryAxisSizingMode = "AUTO"
            slot.paddingTop = slot.paddingBottom = slot.paddingLeft = slot.paddingRight = 8
            slot.itemSpacing = 2
            slot.fills = [paint("primary-light")]
            slot.strokes = [paint("primary")]
            slot.strokeWeight = 1
            slot.setBoundVariable("cornerRadius", vars.get("radius-sm")!)
            await editable(
              slot,
              "Time " + (index + 1),
              index === 2 ? "11:00" : "09:30",
              "primary-ink",
              10
            )
            const event = await editable(
              slot,
              "Event " + (index + 1),
              ["Planning", "", "Design review", "", "Demo"][index],
              "primary-ink",
              12
            )
            event.layoutSizingHorizontal = "FILL"
            event.textAutoResize = "HEIGHT"
          }
        }
        masters.set(kind, node)
        panels.push({
          heading: await label(root, kind, "fg", heading, 22),
          content: node,
          width: node.width,
          height: node.height
        })
      }
    }
    if (plan) {
      for (const kind of ["Tree", "Carousel", "NavigationMenu", "ScrollBlock"]) {
        if (!include(kind)) continue
        const carousel = kind === "Carousel"
        const tree = kind === "Tree"
        const nav = kind === "NavigationMenu"
        const variants = carousel ? ["1", "2", "3"] : tree || nav ? ["Closed", "Open"] : ["Default"]
        const nodes: ComponentNode[] = []
        const actions: FrameNode[][] = []
        for (const [index, variant] of variants.entries()) {
          const node = figma.createComponent()
          root.appendChild(node)
          node.name = (carousel ? "Slide" : "State") + "=" + variant
          node.layoutMode = "VERTICAL"
          node.resize(carousel ? 360 : 280, 100)
          node.counterAxisSizingMode = "FIXED"
          node.primaryAxisSizingMode = "AUTO"
          node.itemSpacing = 6
          node.paddingLeft = node.paddingRight = node.paddingTop = node.paddingBottom = 12
          node.fills = [paint("surface")]
          node.strokes = [paint("border-200")]
          node.setBoundVariable("cornerRadius", vars.get("card-radius")!)
          const makeRow = (name: string, active = false) => {
            const row = figma.createFrame()
            node.appendChild(row)
            row.name = name
            row.layoutMode = "HORIZONTAL"
            row.layoutSizingHorizontal = "FILL"
            row.counterAxisSizingMode = "AUTO"
            row.counterAxisAlignItems = "CENTER"
            row.paddingLeft = row.paddingRight = 8
            row.paddingTop = row.paddingBottom = 6
            row.itemSpacing = 8
            row.fills = active ? [paint("primary-light")] : []
            row.setBoundVariable("cornerRadius", vars.get("radius-sm")!)
            return row
          }
          const triggers: FrameNode[] = []
          if (tree || nav) {
            const trigger = makeRow(tree ? "Projects" : "Products", index === 1)
            const title = await label(trigger, tree ? "Projects" : "Products", "fg", button)
            title.layoutGrow = 1
            placeIcon(trigger, index === 0 ? "ChevronRight" : "ChevronDown", "fg-500", 16)
            triggers.push(trigger)
            if (index === 1)
              for (const [position, value] of (tree
                ? ["Design system", "Playground", "Docs"]
                : ["Overview", "Components", "Themes"]
              ).entries()) {
                const row = makeRow(value, position === 0)
                if (tree) row.paddingLeft = 24
                await label(row, value, position === 0 ? "primary-ink" : "fg")
              }
            if (tree) {
              const archiveRow = makeRow("Archive")
              placeIcon(archiveRow, "ChevronRight", "fg-500", 14)
              await label(archiveRow, "Archive", "fg")
            } else await label(makeRow("Resources"), "Resources", "fg")
          } else if (carousel) {
            const image = figma.createFrame()
            node.appendChild(image)
            image.name = "Slide surface"
            image.layoutMode = "VERTICAL"
            image.resize(336, 144)
            image.layoutSizingHorizontal = "FILL"
            image.primaryAxisAlignItems = image.counterAxisAlignItems = "CENTER"
            image.fills = [paint(["primary-light", "surface-100", "surface-200"][index])]
            image.setBoundVariable("cornerRadius", vars.get("radius-sm")!)
            await label(image, ["Design system", "Components", "Themes"][index], "fg", heading, 20)
            const controls = makeRow("Slide navigation")
            controls.primaryAxisAlignItems = "SPACE_BETWEEN"
            for (const [position, text] of ["‹", variant + " / 3", "›"].entries()) {
              const button = figma.createFrame()
              controls.appendChild(button)
              button.name = position === 0 ? "Previous" : position === 2 ? "Next" : "Position"
              button.layoutMode = "HORIZONTAL"
              button.primaryAxisSizingMode = button.counterAxisSizingMode = "AUTO"
              button.paddingLeft = button.paddingRight = 8
              button.fills = []
              if (position === 0) placeIcon(button, "ChevronLeft", "fg", 16)
              else if (position === 2) placeIcon(button, "ChevronRight", "fg", 16)
              else await label(button, text, "fg", symbol, 12)
              if (position !== 1) triggers.push(button)
            }
          } else {
            const viewport = figma.createFrame()
            node.appendChild(viewport)
            viewport.name = "Scroll viewport"
            viewport.resize(256, 132)
            viewport.layoutSizingHorizontal = "FILL"
            viewport.fills = []
            viewport.clipsContent = true
            const content = figma.createFrame()
            viewport.appendChild(content)
            content.name = "Scrollable content"
            content.layoutMode = "VERTICAL"
            content.counterAxisSizingMode = "AUTO"
            content.itemSpacing = 10
            content.fills = []
            for (let item = 1; item <= 8; item++)
              await label(content, "Scrollable item " + item, "fg")
            const thumb = figma.createRectangle()
            viewport.appendChild(thumb)
            thumb.name = "Scrollbar thumb"
            thumb.resize(4, 46)
            thumb.x = 250
            thumb.y = 4
            thumb.fills = [paint("border-400")]
          }
          node.y = nodes.reduce((height, other) => height + other.height + 24, 0)
          nodes.push(node)
          actions.push(triggers)
        }
        const set = nodes.length === 1 ? nodes[0] : figma.combineAsVariants(nodes, root)
        set.name = kind
        for (const [index, row] of actions.entries())
          for (const [position, trigger] of row.entries()) {
            const target = carousel ? (index + (position === 0 ? 2 : 1)) % 3 : 1 - index
            await trigger.setReactionsAsync([
              {
                trigger: { type: "ON_CLICK" },
                actions: [
                  {
                    type: "NODE",
                    destinationId: nodes[target].id,
                    navigation: "CHANGE_TO",
                    transition: null,
                    preserveScrollPosition: false
                  }
                ]
              }
            ])
          }
        masters.set(kind, nodes[0])
        panels.push({
          heading: await label(root, kind, "fg", heading, 22),
          content: set,
          width: set.width,
          height: set.height
        })
      }
    }
    if (plan) {
      const motion = {
        MotionCard: {
          states: ["Rest", "Lifted"],
          title: "Featured project",
          detail: "Design system updates"
        },
        MotionExpandCard: {
          states: ["Collapsed", "Expanded"],
          title: "Project details",
          detail: "Review the latest design changes before publishing."
        },
        MotionPresence: {
          states: ["Hidden", "Visible"],
          title: "Notification",
          detail: "Your changes have been saved."
        },
        MotionScrollReveal: {
          states: ["Before", "Revealed"],
          title: "Component library",
          detail: "Browse reusable interface building blocks."
        },
        MotionTextReveal: {
          states: ["Before", "Revealed"],
          title: "Build interfaces with motion",
          detail: ""
        },
        MotionCounter: { states: ["Start", "End"], title: "Monthly recurring revenue", detail: "" },
        MotionMarquee: { states: ["Start", "Shifted"], title: "", detail: "" },
        MotionScrollProgress: { states: ["Start", "End"], title: "", detail: "" }
      }
      for (const [kind, config] of Object.entries(motion)) {
        if (!include(kind)) continue
        const progress = kind === "MotionScrollProgress"
        const marquee = kind === "MotionMarquee"
        const textReveal = kind === "MotionTextReveal"
        const counter = kind === "MotionCounter"
        const card = !progress && !marquee && !textReveal && !counter
        const nodes: ComponentNode[] = []
        for (const [index, state] of config.states.entries()) {
          const node = figma.createComponent()
          root.appendChild(node)
          node.name = "State=" + state
          node.layoutMode = "VERTICAL"
          node.resize(300, 100)
          node.counterAxisSizingMode = "FIXED"
          node.primaryAxisSizingMode = "AUTO"
          node.itemSpacing = 10
          node.fills = []
          if (card) {
            node.paddingTop = node.paddingBottom = node.paddingLeft = node.paddingRight = 16
            node.fills = [paint("card-bg")]
            node.strokes = [paint("card-border")]
            node.setBoundVariable("cornerRadius", vars.get("card-radius")!)
            const elevation = effects.get(index === 1 ? "card-shadow" : "button-shadow")
            if (kind === "MotionCard" && elevation) await node.setEffectStyleIdAsync(elevation.id)
          }
          if (config.title) {
            const title = await label(node, config.title, "fg", heading, textReveal ? 26 : 18)
            title.name = "Title"
            title.layoutSizingHorizontal = "FILL"
            title.textAutoResize = "HEIGHT"
            if (textReveal && index === 0) title.opacity = 0.2
          }
          if (config.detail) {
            const detail = await label(node, config.detail, "fg-500")
            detail.name = "Details"
            detail.layoutSizingHorizontal = "FILL"
            detail.textAutoResize = "HEIGHT"
            if (kind === "MotionExpandCard" && index === 0) detail.visible = false
          }
          if (kind === "MotionPresence" || kind === "MotionScrollReveal") {
            node.opacity = index === 0 ? 0.18 : 1
          }
          if (counter) {
            const value = await label(node, index === 0 ? "$0" : "$12,480", "fg", heading, 32)
            value.name = "Value"
          }
          if (progress) {
            const track = figma.createFrame()
            node.appendChild(track)
            track.name = "Track"
            track.resize(300, 4)
            track.fills = [paint("primary-light")]
            const bar = figma.createRectangle()
            track.appendChild(bar)
            bar.name = "Progress"
            bar.resize(index === 0 ? 12 : 300, 4)
            bar.fills = [paint("primary")]
            await label(node, index === 0 ? "4%" : "100%", "fg-500", body, 12)
          }
          if (marquee) {
            const clip = figma.createFrame()
            node.appendChild(clip)
            clip.name = "Marquee viewport"
            clip.resize(300, 40)
            clip.clipsContent = true
            clip.fills = []
            const rail = figma.createFrame()
            clip.appendChild(rail)
            rail.name = "Marquee track"
            rail.layoutMode = "HORIZONTAL"
            rail.primaryAxisSizingMode = rail.counterAxisSizingMode = "AUTO"
            rail.itemSpacing = 8
            rail.fills = []
            for (const name of ["Vue", "Reka UI", "ECharts", "Shiki", "TipTap"]) {
              const chip = figma.createFrame()
              rail.appendChild(chip)
              chip.name = name
              chip.layoutMode = "HORIZONTAL"
              chip.primaryAxisSizingMode = chip.counterAxisSizingMode = "AUTO"
              chip.paddingLeft = chip.paddingRight = 12
              chip.paddingTop = chip.paddingBottom = 8
              chip.fills = [paint("surface-100")]
              chip.setBoundVariable("cornerRadius", vars.get("radius-sm")!)
              await label(chip, name, "fg")
            }
            rail.x = index === 0 ? 0 : -68
          }
          node.x = index * 328
          nodes.push(node)
        }
        const set = figma.combineAsVariants(nodes, root)
        set.name = kind
        for (const [index, node] of nodes.entries()) {
          await node.setReactionsAsync([
            {
              trigger: { type: kind === "MotionCard" ? "ON_HOVER" : "ON_CLICK" },
              actions: [
                {
                  type: "NODE",
                  destinationId: nodes[1 - index].id,
                  navigation: "CHANGE_TO",
                  transition: {
                    type: "SMART_ANIMATE",
                    duration: 0.25,
                    easing: { type: "EASE_IN_AND_OUT" }
                  },
                  preserveScrollPosition: false
                }
              ]
            }
          ])
        }
        masters.set(kind, nodes[0])
        panels.push({
          heading: await label(root, kind, "fg", heading, 22),
          content: set,
          width: set.width,
          height: set.height
        })
      }
    }
    if (plan) {
      const examples = {
        MotionDrawerStack: {
          states: ["Front", "Back"],
          items: ["Inbox", "Notifications", "Archive"]
        },
        MotionReorder: {
          states: ["Original", "Reordered"],
          items: ["Design", "Review", "Publish"]
        },
        MotionTabs: {
          states: ["Design", "Motion", "Tokens"],
          items: ["Design", "Motion", "Tokens"]
        },
        Reveal: { states: ["Before", "Revealed"], items: ["Welcome", "Your workspace is ready."] },
        StaggerList: {
          states: ["Before", "Revealed"],
          items: ["Plan project", "Review design", "Publish update"]
        },
        Transition: { states: ["Before", "After"], items: ["Project overview", "Recent changes"] }
      }
      for (const [kind, config] of Object.entries(examples)) {
        if (!include(kind)) continue
        const tabs = kind === "MotionTabs"
        const stack = kind === "MotionDrawerStack"
        const reorder = kind === "MotionReorder"
        const stagger = kind === "StaggerList"
        const nodes: ComponentNode[] = []
        const actions: FrameNode[][] = []
        for (const [index, state] of config.states.entries()) {
          const node = figma.createComponent()
          root.appendChild(node)
          node.name = "State=" + state
          node.layoutMode = "VERTICAL"
          node.resize(328, 110)
          node.counterAxisSizingMode = "FIXED"
          node.primaryAxisSizingMode = "AUTO"
          node.paddingTop = node.paddingBottom = node.paddingLeft = node.paddingRight = 12
          node.itemSpacing = 8
          node.fills = [paint("surface")]
          node.strokes = [paint("border-200")]
          node.setBoundVariable("cornerRadius", vars.get("card-radius")!)
          const row = (
            parent: FrameNode | ComponentNode,
            name: string,
            ink: string,
            background?: string
          ) => {
            const frame = figma.createFrame()
            parent.appendChild(frame)
            frame.name = name
            frame.layoutMode = "HORIZONTAL"
            frame.primaryAxisSizingMode = frame.counterAxisSizingMode = "AUTO"
            frame.counterAxisAlignItems = "CENTER"
            frame.paddingTop = frame.paddingBottom = 8
            frame.paddingLeft = frame.paddingRight = 10
            frame.fills = background ? [paint(background)] : []
            frame.setBoundVariable("cornerRadius", vars.get("radius-sm")!)
            return { frame, ink }
          }
          const clickable: FrameNode[] = []
          if (tabs) {
            const strip = figma.createFrame()
            node.appendChild(strip)
            strip.name = "Tab strip"
            strip.layoutMode = "HORIZONTAL"
            strip.primaryAxisSizingMode = strip.counterAxisSizingMode = "AUTO"
            strip.itemSpacing = 4
            strip.fills = []
            for (const [position, value] of config.items.entries()) {
              const { frame, ink } = row(
                strip,
                value,
                position === index ? "primary-on" : "fg",
                position === index ? "primary" : "surface-100"
              )
              await label(frame, value, ink, button, 13)
              clickable.push(frame)
            }
            const panel = row(node, "Tab panel", "fg", "surface-100").frame
            panel.layoutSizingHorizontal = "FILL"
            await label(
              panel,
              ["Component library", "Motion presets", "Theme variables"][index],
              "fg"
            )
          } else if (stack) {
            const viewport = figma.createFrame()
            node.appendChild(viewport)
            viewport.name = "Drawer stack"
            viewport.resize(304, 148)
            viewport.fills = []
            for (let position = config.items.length - 1; position >= 0; position--) {
              const value = config.items[(position + index) % config.items.length]
              const { frame } = row(
                viewport,
                value,
                "fg",
                position === 0 ? "surface" : "surface-100"
              )
              frame.primaryAxisSizingMode = frame.counterAxisSizingMode = "FIXED"
              frame.resize(286 - position * 18, 112)
              frame.x = position * 9
              frame.y = position * 15
              frame.strokes = [paint("border-200")]
              await label(frame, value, "fg", heading, 17)
            }
          } else {
            const order =
              reorder && index === 1 ? [1, 0, 2] : config.items.map((_, position) => position)
            for (const position of order) {
              const value = config.items[position]
              const { frame, ink } = row(
                node,
                value,
                "fg",
                reorder || stagger ? "surface-100" : undefined
              )
              frame.layoutSizingHorizontal = "FILL"
              if (reorder) placeIcon(frame, "GripVertical", "fg-500", 14)
              await label(
                frame,
                value,
                ink,
                position === 0 && !reorder && !stagger ? heading : body
              )
              if (index === 0 && !reorder) frame.opacity = stagger ? 0.22 + position * 0.1 : 0.2
            }
          }
          node.x = index * 352
          nodes.push(node)
          actions.push(clickable)
        }
        const set = figma.combineAsVariants(nodes, root)
        set.name = kind
        for (const [index, node] of nodes.entries()) {
          const triggers = tabs ? actions[index] : [node]
          for (const [position, trigger] of triggers.entries()) {
            const target = tabs ? position : 1 - index
            if (target === index) continue
            await trigger.setReactionsAsync([
              {
                trigger: { type: reorder ? "ON_DRAG" : "ON_CLICK" },
                actions: [
                  {
                    type: "NODE",
                    destinationId: nodes[target].id,
                    navigation: "CHANGE_TO",
                    transition: {
                      type: "SMART_ANIMATE",
                      duration: 0.25,
                      easing: { type: "EASE_IN_AND_OUT" }
                    },
                    preserveScrollPosition: false
                  }
                ]
              }
            ])
          }
        }
        masters.set(kind, nodes[0])
        panels.push({
          heading: await label(root, kind, "fg", heading, 22),
          content: set,
          width: set.width,
          height: set.height
        })
      }
    }
    if (plan) {
      for (const kind of ["Logo", "Map", "Provider", "ThemeConfigurator", "VisuallyHidden"]) {
        if (!include(kind)) continue
        const node = figma.createComponent()
        root.appendChild(node)
        node.name = kind
        node.layoutMode = "VERTICAL"
        node.counterAxisSizingMode = "AUTO"
        node.itemSpacing = 10
        node.fills = []
        const editable = async (
          parent: FrameNode | ComponentNode,
          key: string,
          value: string,
          ink = "fg",
          size = 14
        ) => {
          const text = await label(parent, value, ink, body, size)
          text.componentPropertyReferences = {
            characters: node.addComponentProperty(key, "TEXT", value)
          }
          return text
        }
        if (kind === "Logo") {
          node.layoutMode = "HORIZONTAL"
          node.counterAxisAlignItems = "CENTER"
          const mark = figma.createRectangle()
          node.appendChild(mark)
          mark.name = "Replace with brand artwork"
          mark.resize(32, 32)
          mark.fills = [paint("primary")]
          mark.setBoundVariable("cornerRadius", vars.get("radius-sm")!)
          await editable(node, "Brand name", "TactUI", "fg", 20)
        } else if (kind === "Map") {
          const map = figma.createFrame()
          node.appendChild(map)
          map.name = "Map viewport"
          map.resize(480, 280)
          map.fills = [paint("surface-200")]
          map.strokes = [paint("border-200")]
          map.clipsContent = true
          map.setBoundVariable("cornerRadius", vars.get("card-radius")!)
          const geometry = figma.createNodeFromSvg(
            '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="280" viewBox="0 0 480 280" fill="none" stroke="black"><path stroke-width="26" d="M-10 205Q175 165 245 224T490 170"/><path stroke-width="5" d="M96 0v280M195 0v280M348 0v280M0 92h480M0 156h480"/></svg>'
          )
          map.appendChild(geometry)
          geometry.name = "Water and streets"
          for (const [index, child] of geometry
            .findAll((layer) => layer.type === "VECTOR")
            .entries()) {
            if (child.type === "VECTOR" && child.strokes.length)
              child.strokes = [paint(index === 0 ? "primary-light" : "surface")]
          }
          for (const [index, [x, y]] of [
            [126, 98],
            [236, 136],
            [356, 78]
          ].entries()) {
            const marker = figma.createEllipse()
            map.appendChild(marker)
            marker.name = "Marker " + (index + 1)
            marker.resize(14, 14)
            marker.x = x
            marker.y = y
            marker.fills = [paint("primary")]
            marker.strokes = [paint("surface")]
            marker.strokeWeight = 2
          }
          const searchBar = figma.createFrame()
          map.appendChild(searchBar)
          searchBar.name = "Search bar"
          searchBar.layoutMode = "HORIZONTAL"
          searchBar.resize(196, 32)
          searchBar.primaryAxisSizingMode = searchBar.counterAxisSizingMode = "FIXED"
          searchBar.counterAxisAlignItems = "CENTER"
          searchBar.paddingLeft = searchBar.paddingRight = 10
          searchBar.itemSpacing = 6
          searchBar.x = 12
          searchBar.y = 12
          searchBar.fills = [paint("surface")]
          searchBar.strokes = [paint("border-200")]
          searchBar.setBoundVariable("cornerRadius", vars.get("input-radius")!)
          placeIcon(searchBar, "Search", "fg-500", 13)
          await label(searchBar, "Search places…", "fg-500", body, 12)
          searchBar.componentPropertyReferences = {
            visible: node.addComponentProperty("Searchable", "BOOLEAN", true)
          }
          const layers = figma.createFrame()
          map.appendChild(layers)
          layers.name = "Layer switcher"
          layers.layoutMode = "HORIZONTAL"
          layers.primaryAxisSizingMode = layers.counterAxisSizingMode = "AUTO"
          layers.paddingTop = layers.paddingBottom = layers.paddingLeft = layers.paddingRight = 2
          layers.itemSpacing = 2
          layers.fills = [paint("surface")]
          layers.strokes = [paint("border-200")]
          layers.setBoundVariable("cornerRadius", vars.get("radius-sm")!)
          for (const [idx, layerName] of ["Streets", "Satellite", "Dark"].entries()) {
            const tab = figma.createFrame()
            layers.appendChild(tab)
            tab.name = layerName
            tab.layoutMode = "HORIZONTAL"
            tab.primaryAxisSizingMode = tab.counterAxisSizingMode = "AUTO"
            tab.paddingTop = tab.paddingBottom = 4
            tab.paddingLeft = tab.paddingRight = 8
            tab.fills = idx === 0 ? [paint("primary-light")] : []
            tab.setBoundVariable("cornerRadius", vars.get("radius-xs")!)
            await label(
              tab,
              layerName,
              idx === 0 ? "primary-ink" : "fg-500",
              idx === 0 ? button : body,
              11
            )
          }
          layers.x = 480 - layers.width - 12
          layers.y = 12
          layers.componentPropertyReferences = {
            visible: node.addComponentProperty("Layer switcher", "BOOLEAN", true)
          }
          const zoomStack = figma.createFrame()
          map.appendChild(zoomStack)
          zoomStack.name = "Zoom controls"
          zoomStack.layoutMode = "VERTICAL"
          zoomStack.primaryAxisSizingMode = zoomStack.counterAxisSizingMode = "AUTO"
          zoomStack.fills = [paint("surface")]
          zoomStack.strokes = [paint("border-200")]
          zoomStack.clipsContent = true
          zoomStack.setBoundVariable("cornerRadius", vars.get("radius-sm")!)
          for (const [idx, iconName] of (["Plus", "Minus"] as const).entries()) {
            if (idx > 0) {
              const sep = figma.createRectangle()
              zoomStack.appendChild(sep)
              sep.name = "Divider"
              sep.resize(28, 1)
              sep.fills = [paint("border-100")]
            }
            const btn = figma.createFrame()
            zoomStack.appendChild(btn)
            btn.name = iconName === "Plus" ? "Zoom in" : "Zoom out"
            btn.layoutMode = "HORIZONTAL"
            btn.resize(28, 28)
            btn.primaryAxisAlignItems = btn.counterAxisAlignItems = "CENTER"
            btn.fills = []
            placeIcon(btn, iconName, "fg", 13)
          }
          zoomStack.x = 480 - zoomStack.width - 12
          zoomStack.y = 280 - zoomStack.height - 12
          zoomStack.componentPropertyReferences = {
            visible: node.addComponentProperty("Controls", "BOOLEAN", true)
          }
        } else if (kind === "VisuallyHidden") {
          const text = await editable(node, "Accessible text", "Project details")
          text.name = "Screen-reader text"
          text.visible = false
          text.componentPropertyReferences = {
            ...text.componentPropertyReferences,
            visible: node.addComponentProperty("Show for annotation", "BOOLEAN", false)
          }
          node.resize(1, 1)
        } else {
          const provider = kind === "Provider"
          node.paddingLeft = node.paddingRight = node.paddingTop = node.paddingBottom = 16
          node.fills = [paint(provider ? "bg" : "surface")]
          node.strokes = [paint("border-200")]
          node.setBoundVariable("cornerRadius", vars.get("card-radius")!)
          const heading = await editable(
            node,
            "Title",
            provider ? "Themed content" : "Theme settings",
            "fg",
            18
          )
          heading.name = "Title"
          if (provider) {
            const action = masters.get("Button")?.createInstance()
            if (action) {
              node.appendChild(action)
              action.isExposedInstance = true
            }
          } else {
            for (const [key, value] of [
              ["Theme", k.preset],
              ["Appearance", night ? "Dark" : "Light"],
              ["Density", "Default"]
            ]) {
              const row = figma.createFrame()
              node.appendChild(row)
              row.name = key
              row.layoutMode = "HORIZONTAL"
              row.resize(264, 36)
              row.counterAxisAlignItems = "CENTER"
              row.primaryAxisAlignItems = "SPACE_BETWEEN"
              row.paddingLeft = row.paddingRight = 10
              row.fills = [paint("surface-100")]
              row.setBoundVariable("cornerRadius", vars.get("input-radius")!)
              await label(row, key, "fg-500")
              await editable(row, key, value)
            }
          }
        }
        masters.set(kind, node)
        panels.push({
          heading: await label(root, kind, "fg", heading, 22),
          content: node,
          width: node.width,
          height: node.height
        })
      }
    }
    for (const [kind, preview] of Object.entries(k.previews ?? {})) {
      if (
        !include(kind) ||
        masters.has(kind) ||
        !/^[a-zA-Z0-9]+$/.test(kind) ||
        !Number.isFinite(preview.width) ||
        !Number.isFinite(preview.height) ||
        preview.width <= 0 ||
        preview.height <= 0 ||
        preview.layers.length > 400
      )
        continue
      const title = await label(root, kind, "fg", heading, 22)
      title.x = 40
      title.y = y
      y += title.height + 16
      const component = figma.createComponent()
      root.appendChild(component)
      component.name = kind
      component.resize(
        Math.min(4000, Math.max(1, preview.width)),
        Math.min(4000, Math.max(1, preview.height))
      )
      component.fills = []
      component.clipsContent = true
      const containers = new Map<number, FrameNode>()
      const layouts: {
        node: FrameNode
        layout: NonNullable<(typeof preview.layers)[number]["layout"]>
      }[] = []
      for (const [index, layer] of preview.layers.entries()) {
        if (
          ![layer.x, layer.y, layer.width, layer.height, layer.radius].every(Number.isFinite) ||
          layer.width <= 0 ||
          layer.height <= 0
        )
          continue
        const ink = layer.fill && k.colors[layer.fill] ? layer.fill : "fg"
        const parent =
          layer.parent !== undefined ? (containers.get(layer.parent) ?? component) : component
        const origin =
          layer.parent !== undefined && containers.has(layer.parent)
            ? preview.layers[layer.parent]
            : { x: 0, y: 0 }
        const x = layer.x - origin.x,
          y = layer.y - origin.y
        if (
          layer.svg &&
          layer.svg.length < 200000 &&
          /^<svg[\s>]/i.test(layer.svg) &&
          !/<(?:script|foreignObject)|(?:href|src)\s*=/i.test(layer.svg)
        ) {
          try {
            const node = figma.createNodeFromSvg(layer.svg)
            if (layer.stroke && k.colors[layer.stroke]) {
              for (const vector of node.findAll((n) => n.type === "VECTOR")) {
                if (vector.type !== "VECTOR") continue
                if (vector.strokes.length) vector.strokes = [paint(layer.stroke)]
                if (vector.fills !== figma.mixed && vector.fills.length)
                  vector.fills = [paint(layer.stroke)]
              }
            }
            parent.appendChild(node)
            node.x = x
            node.y = y
          } catch {
            /* unsupported SVG */
          }
        } else if (layer.text) {
          const node = await label(
            parent,
            layer.text,
            ink,
            body,
            Math.min(96, Math.max(8, layer.fontSize || 14)) / (k.numbers["type-scale"] || 1)
          )
          if (node.width > layer.width + 3 && layer.height > (layer.fontSize || 14) * 1.6) {
            node.textAutoResize = "HEIGHT"
            node.resize(layer.width + 2, node.height)
          }
          node.x = x
          node.y = y
        } else {
          const node = figma.createFrame()
          parent.appendChild(node)
          containers.set(index, node)
          node.clipsContent = !!layer.clip
          if (layer.layout) layouts.push({ node, layout: layer.layout })
          node.name = layer.name
          node.resize(Math.max(1, layer.width), Math.max(1, layer.height))
          node.x = x
          node.y = y
          node.cornerRadius = Math.min(layer.radius, layer.width / 2, layer.height / 2)
          node.fills = layer.fill ? [paint(ink)] : []
          if (layer.stroke && k.colors[layer.stroke]) {
            node.strokes = [paint(layer.stroke)]
            node.strokeWeight = 1
          }
        }
      }
      for (const { node, layout } of layouts.reverse()) {
        const width = node.width,
          height = node.height
        const positions = node.children.map((c) => ({ c, x: c.x, y: c.y }))
        node.layoutMode = layout.direction
        node.primaryAxisSizingMode = "FIXED"
        node.counterAxisSizingMode = "FIXED"
        node.resize(width, height)
        const [top, right, bottom, left] = layout.padding
        node.paddingTop = top
        node.paddingRight = right
        node.paddingBottom = bottom
        node.paddingLeft = left
        node.itemSpacing = layout.gap
        node.counterAxisAlignItems = layout.align
        if (positions.some(({ c, x, y }) => Math.abs(c.x - x) > 1 || Math.abs(c.y - y) > 1)) {
          node.layoutMode = "NONE"
          for (const { c, x, y } of positions) {
            c.x = x
            c.y = y
          }
        }
      }
      const previewWidth = Math.min(4000, Math.max(1, preview.width))
      const previewHeight = Math.min(4000, Math.max(1, preview.height))
      component.resize(previewWidth, previewHeight)
      component.x = 40
      component.y = y
      masters.set(kind, component)
      panels.push({
        heading: title,
        content: component,
        width: component.width,
        height: component.height
      })
    }
    if (iconMasters.size > 0) {
      const iconNodes = [...iconMasters.values()]
      const iconCols = Math.min(8, iconNodes.length)
      for (const [idx, iconComp] of iconNodes.entries()) {
        iconComp.x = (idx % iconCols) * 44
        iconComp.y = Math.floor(idx / iconCols) * 44
      }
      const iconSet = iconNodes.length > 1 ? figma.combineAsVariants(iconNodes, root) : iconNodes[0]
      iconSet.name = "Icon"
      masters.set("Icon", iconNodes[0])
      panels.push({
        heading: await label(root, "Icon", "fg", heading, 22),
        content: iconSet,
        width: iconCols * 44,
        height: Math.ceil(iconNodes.length / iconCols) * 44
      })
    }
    if (plan) {
      const missing = Object.keys(plan.groups).filter((kind) => !masters.has(kind))
      if (missing.length) throw Error("Missing components: " + missing.join(", "))
    }
    const neutral = (gray: number): SolidPaint => ({
      type: "SOLID",
      color: { r: gray, g: gray, b: gray }
    })
    if (plan?.foundations) {
      const palette = figma.createFrame()
      root.appendChild(palette)
      palette.name = "Foundations"
      palette.layoutMode = "VERTICAL"
      palette.counterAxisSizingMode = "AUTO"
      palette.itemSpacing = 18
      palette.fills = []
      for (const key of [
        "primary",
        "primary-hover",
        "primary-light",
        "bg",
        "surface",
        "fg",
        "border-200",
        "danger",
        "success"
      ]) {
        if (!k.colors[key]) continue
        const row = figma.createFrame()
        palette.appendChild(row)
        row.layoutMode = "HORIZONTAL"
        row.counterAxisSizingMode = "AUTO"
        row.counterAxisAlignItems = "CENTER"
        row.itemSpacing = 20
        row.fills = []
        const swatch = figma.createRectangle()
        row.appendChild(swatch)
        swatch.resize(120, 40)
        swatch.fills = [paint(key)]
        await label(row, key, "fg")
      }
      await label(palette, k.fonts.display + " · Heading", "fg", heading, 24)
      await label(palette, k.fonts.body + " · Body", "fg")
      panels.unshift({
        heading: await label(root, "Foundations", "fg", heading, 22),
        content: palette,
        width: palette.width,
        height: palette.height
      })
    }
    const templates = new Set<string>()
    if (plan?.examples) {
      for (const [title, kinds] of Object.entries({
        Dashboard: ["TopNav", "MetricCard", "AreaChart", "DataTable"],
        "Account settings": ["Avatar", "Input", "Select", "Checkbox", "Button"]
      })) {
        if (!kinds.every((n) => masters.has(n))) continue
        const screen = figma.createFrame()
        root.appendChild(screen)
        screen.name = title
        screen.layoutMode = "VERTICAL"
        screen.counterAxisSizingMode = "AUTO"
        screen.itemSpacing = 24
        screen.paddingTop = screen.paddingBottom = screen.paddingLeft = screen.paddingRight = 32
        screen.fills = [paint("surface")]
        await label(screen, title, "fg", heading, 24)
        for (const key of kinds) {
          const instance = masters.get(key)!.createInstance()
          screen.appendChild(instance)
          if (title === "Account settings") {
            const field = Object.keys(instance.componentProperties).find((k) =>
              k.startsWith("Label#")
            )
            const values: Record<string, string> = {
              Button: "Save changes",
              Input: "Mira Reyes",
              Select: "Design",
              Checkbox: "Email notifications"
            }
            if (field && values[key]) instance.setProperties({ [field]: values[key] })
          }
        }
        templates.add(title)
        panels.push({
          heading: await label(root, title, "fg", heading, 22),
          content: screen,
          width: screen.width,
          height: screen.height
        })
      }
    }
    const byGroup = new Map<
      string,
      { panel: FrameNode; canvas: FrameNode; contentWidth: number }[]
    >()
    for (const { heading: caption, content } of panels) {
      const key = caption.characters
      const group = templates.has(key)
        ? "Templates"
        : (plan?.groups[key] ?? (key === "Foundations" ? key : "Components"))
      const panel = figma.createFrame()
      root.appendChild(panel)
      panel.name = key
      panel.fills = [neutral(1)]
      panel.strokes = [neutral(0.88)]
      panel.strokeWeight = 1
      panel.cornerRadius = 12
      panel.clipsContent = false
      panel.appendChild(caption)
      caption.fontName = symbol
      caption.fontSize = 18
      caption.fills = [neutral(0.12)]
      caption.x = 24
      caption.y = 20
      let offset = caption.y + caption.height + 10
      const width = Math.max(440, content.width + 88, caption.width + 48)
      const description = plan?.descriptions[key]
      if (description && plan?.documentation) {
        const note = await label(panel, description, "fg", symbol, 12)
        note.fills = [neutral(0.4)]
        note.textAutoResize = "HEIGHT"
        note.resize(Math.min(width - 48, 600), note.height)
        note.x = 24
        note.y = offset
        offset += note.height + 14
      }
      const states = recipes[key]
        ? Array.from(
            new Set(
              selectedRecipes(key, plan)
                .map((r) => r.axes.State)
                .filter(Boolean)
            )
          )
        : []
      if (states.length > 1) {
        const legend = await label(panel, states.join("  ·  "), "fg", symbol, 11)
        legend.fills = [neutral(0.45)]
        legend.x = 24
        legend.y = offset
        offset += legend.height + 12
      }
      const canvas = figma.createFrame()
      panel.appendChild(canvas)
      canvas.name = "Preview / " + key
      canvas.fills = [paint("bg")]
      canvas.cornerRadius = 8
      canvas.clipsContent = false
      canvas.resize(width - 32, content.height + 56)
      canvas.x = 16
      canvas.y = offset
      if (content.type === "COMPONENT_SET") content.clipsContent = false
      canvas.appendChild(content)
      content.x = 28
      content.y = 28
      panel.resize(width, offset + canvas.height + 16)
      if (!byGroup.has(group)) byGroup.set(group, [])
      byGroup.get(group)!.push({ panel, canvas, contentWidth: width })
    }
    const builtSections: {
      group: string
      section: SectionNode
      page?: PageNode
      naturalWidth: number
      height: number
    }[] = []
    for (const [group, entries] of byGroup) {
      let page: PageNode | undefined
      if (plan?.pages) {
        try {
          page = figma.createPage()
          pages.push(page)
          page.name = name + " / " + group
        } catch {
          if (!warnings.includes("Page limit")) warnings.push("Page limit")
        }
      }
      const section = figma.createSection()
      sections.push(section)
      if (page) page.appendChild(section)
      section.setPluginData("tactCollection", collection.id)
      section.name = name + " / " + group
      section.fills = [neutral(0.96)]

      const PAD = 48
      const GAP = 32
      const MAX_ROW_WIDTH = 2400
      // Sort slightly wider items first within natural shelf rows so rows pack tightly without stretching cards
      const rows: { items: typeof entries; width: number; height: number }[] = []
      let currentRow: typeof entries = []
      let rowW = 0
      let rowH = 0
      for (const entry of entries) {
        if (currentRow.length > 0 && rowW + GAP + entry.contentWidth > MAX_ROW_WIDTH) {
          rows.push({ items: currentRow, width: rowW, height: rowH })
          currentRow = []
          rowW = 0
          rowH = 0
        }
        currentRow.push(entry)
        rowW = currentRow.length === 1 ? entry.contentWidth : rowW + GAP + entry.contentWidth
        rowH = Math.max(rowH, entry.panel.height)
      }
      if (currentRow.length) rows.push({ items: currentRow, width: rowW, height: rowH })

      let cursorY = PAD
      let maxSectionW = 0
      for (const row of rows) {
        let cursorX = PAD
        for (const entry of row.items) {
          section.appendChild(entry.panel)
          entry.panel.x = cursorX
          entry.panel.y = cursorY
          cursorX += entry.contentWidth + GAP
        }
        maxSectionW = Math.max(maxSectionW, row.width)
        cursorY += row.height + GAP
      }

      const naturalWidth = maxSectionW + PAD * 2
      const height = Math.max(PAD * 2, cursorY - GAP + PAD)
      section.resizeWithoutConstraints(naturalWidth, height)
      builtSections.push({ group, section, page, naturalWidth, height })
    }
    const singlePageSections = builtSections.filter((s) => !s.page)
    for (const s of builtSections) {
      if (s.page) {
        s.section.x = 0
        s.section.y = 0
      }
    }
    if (singlePageSections.length) {
      const COL_GAP = 140
      const ROW_GAP = 140
      const foundations = singlePageSections.find((s) => s.group === "Foundations")
      const rest = singlePageSections
        .filter((s) => s.group !== "Foundations")
        .sort((a, b) => b.height - a.height)
      const colCount = rest.length >= 9 ? 4 : rest.length >= 4 ? 3 : Math.max(1, rest.length)
      const buckets: (typeof singlePageSections)[] = Array.from({ length: colCount }, () => [])
      const colH = Array.from({ length: colCount }, () => 0)

      if (foundations) {
        buckets[0].push(foundations)
        colH[0] = foundations.height + ROW_GAP
      }
      for (const s of rest) {
        const minH = Math.min(...colH)
        const col = colH.indexOf(minH)
        buckets[col].push(s)
        colH[col] += s.height + ROW_GAP
      }

      let colX = root.x
      for (const bucket of buckets) {
        if (!bucket.length) continue
        let colY = root.y
        const maxW = Math.max(...bucket.map((s) => s.naturalWidth))
        for (const s of bucket) {
          s.section.x = colX
          s.section.y = colY
          colY += s.height + ROW_GAP
        }
        colX += maxW + COL_GAP
      }
    }
    root.remove()
    if (pages.length) await figma.setCurrentPageAsync(pages[0])
    const pageSections = sections.filter((s) => s.parent === figma.currentPage)
    if (pageSections.length) {
      figma.currentPage.selection = [pageSections[0]]
      figma.viewport.scrollAndZoomIntoView(pageSections)
    } else if (figma.currentPage !== original) await figma.setCurrentPageAsync(original)

    return (
      "Created " +
      name +
      (dark
        ? " · Light + Dark"
        : night
          ? " · Dark"
          : plan?.mode === "Light"
            ? " · Light"
            : " · Light only (mode limit)") +
      (warnings.length ? " · Fallback: " + warnings.join(", ") : "")
    )
  } catch (error) {
    if (!root.removed) root.remove()
    for (const section of sections) if (!section.removed) section.remove()
    for (const page of pages) if (!page.removed) page.remove()
    for (const style of styles) style.remove()
    collection.remove()
    throw error
  }
}
async function updateTokens(k: Kit) {
  validate(k)
  const section = figma.currentPage.selection[0]
  if (figma.currentPage.selection.length !== 1 || section?.type !== "SECTION")
    throw Error("Select one generated TactUI section.")
  const id = section.getPluginData("tactCollection")
  const collection = id && (await figma.variables.getVariableCollectionByIdAsync(id))
  if (!collection) throw Error("No linked TactUI collection found.")
  const variables = await figma.variables.getLocalVariablesAsync()
  let updated = 0
  for (const variable of variables) {
    if (variable.variableCollectionId !== id) continue
    const [group, key] = variable.name.split("/")
    for (const mode of collection.modes) {
      const value =
        group === "Color"
          ? k.colors[key]?.[mode.name === "Dark" ? 1 : 0]
          : group === "Number"
            ? k.numbers[key]
            : undefined
      if (value === undefined) continue
      variable.setValueForMode(mode.modeId, value)
      updated++
    }
  }
  return "Updated " + updated + " token values in " + collection.name
}
figma.showUI(__html__, { width: 400, height: 470, themeColors: true })
let busy = false
figma.ui.onmessage = async (kit: Kit & { updateTokens?: boolean }) => {
  if (busy) return
  busy = true
  try {
    figma.closePlugin(kit.updateTokens ? await updateTokens(kit) : await generate(kit))
  } catch (e) {
    figma.ui.postMessage(String(e))
  } finally {
    busy = false
  }
}
