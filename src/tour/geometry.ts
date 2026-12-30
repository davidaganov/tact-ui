// A flush child can inherit the visible corners of a clipping card.
export const outlineRadius = (element: Element, box: DOMRect, pad: number) => {
  const corners = [
    "borderTopLeftRadius",
    "borderTopRightRadius",
    "borderBottomRightRadius",
    "borderBottomLeftRadius"
  ] as const
  const radii = [0, 0, 0, 0]
  for (let node: Element | null = element; node; node = node.parentElement) {
    const style = getComputedStyle(node)
    if (node !== element && style.overflow === "visible") continue
    const rect = node.getBoundingClientRect()
    corners.forEach((corner, i) => {
      const x = i === 0 || i === 3 ? "left" : "right"
      const y = i < 2 ? "top" : "bottom"
      if (Math.abs(rect[x] - box[x]) > 2 || Math.abs(rect[y] - box[y]) > 2) return
      const value = style[corner]
      const max = Math.min(rect.width, rect.height) / 2
      const px = parseFloat(value) * (value.endsWith("%") ? max / 50 : 1)
      radii[i] = Math.max(radii[i], Math.min(max, px || 0))
    })
  }
  return radii.map((r) => Math.max(0, r + pad) + "px").join(" ")
}
