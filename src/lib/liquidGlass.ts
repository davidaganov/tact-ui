export interface LiquidGlassSpec {
  width: number
  height: number
  radius: number
  bezel: number
  thickness: number
  refractiveIndex: number
  specularOpacity: number
  specularSaturation: number
  blur: number
  strength: number
  range?: boolean
  magnify?: boolean
  magnifyingScale?: number
  dpr?: number
}

interface GlassAsset {
  displacementUrl: string
  specularUrl: string
  magnifyingUrl: string
  scale: number
}

const MAX_CACHE = 64
const assetCache = new Map<string, GlassAsset>()

const convexSquircle = (x: number) => Math.pow(1 - Math.pow(1 - x, 4), 0.25)

function computeBezelProfile(
  thickness: number,
  bezel: number,
  refractiveIndex: number,
  samples = 128
): number[] {
  const eta = 1 / refractiveIndex
  return Array.from({ length: samples }, (_, i) => {
    const x = i / samples
    const y = convexSquircle(x)
    const dx = x < 1 ? 0.0001 : -0.0001
    const derivative = (convexSquircle(x + dx) - y) / dx
    const len = Math.hypot(derivative, 1)
    const nx = -derivative / len
    const ny = -1 / len
    const k = 1 - eta * eta * (1 - ny * ny)
    if (k < 0) return 0
    const kSqrt = Math.sqrt(k)
    const rx = -(eta * ny + kSqrt) * nx
    const ry = eta - (eta * ny + kSqrt) * ny
    if (Math.abs(ry) < 1e-5) return 0
    return rx * ((y * bezel + thickness) / ry)
  })
}

function roundedRectSdf(
  px: number,
  py: number,
  halfW: number,
  halfH: number,
  radius: number
): { dist: number; gx: number; gy: number } {
  const bx = Math.max(0, halfW - radius)
  const by = Math.max(0, halfH - radius)
  const qx = Math.abs(px) - bx
  const qy = Math.abs(py) - by
  const ox = Math.max(qx, 0)
  const oy = Math.max(qy, 0)
  const outside = Math.hypot(ox, oy)
  const inside = Math.min(Math.max(qx, qy), 0)
  const dist = outside + inside - radius

  let gx = 0
  let gy = 0
  if (outside > 1e-4) {
    gx = (ox / outside) * Math.sign(px || 1)
    gy = (oy / outside) * Math.sign(py || 1)
  } else if (qx > qy) {
    gx = Math.sign(px || 1)
  } else {
    gy = Math.sign(py || 1)
  }
  return { dist, gx, gy }
}

function imageDataToUrl(data: ImageData): string {
  const canvas = document.createElement("canvas")
  canvas.width = data.width
  canvas.height = data.height
  const ctx = canvas.getContext("2d")
  if (!ctx) return ""
  ctx.putImageData(data, 0, 0)
  return canvas.toDataURL("image/png")
}

function generateMagnifyingUrl(bw: number, bh: number): string {
  const img = new ImageData(bw, bh)
  const cx = bw / 2
  const cy = bh / 2
  for (let y = 0; y < bh; y++) {
    const dy = (y - cy) / Math.max(1, cy)
    for (let x = 0; x < bw; x++) {
      const dx = (x - cx) / Math.max(1, cx)
      const offset = (y * bw + x) * 4
      img.data[offset] = Math.round(128 - dx * 127)
      img.data[offset + 1] = Math.round(128 - dy * 127)
      img.data[offset + 2] = 0
      img.data[offset + 3] = 255
    }
  }
  return imageDataToUrl(img)
}

function generateAssets(spec: LiquidGlassSpec): GlassAsset {
  const dpr = spec.dpr ?? 2
  const w = Math.max(12, Math.round(spec.width))
  const h = Math.max(12, Math.round(spec.height))
  const bw = Math.floor(w * dpr)
  const bh = Math.floor(h * dpr)
  const radius = Math.max(2, Math.min(spec.radius, Math.min(w, h) / 2)) * dpr
  const bezel = Math.max(4, Math.min(spec.bezel, Math.min(w, h) / 2)) * dpr
  const key = `${bw}x${bh}:${Math.round(radius)}:${Math.round(bezel)}:${spec.thickness}:${spec.refractiveIndex}:${spec.magnify ? 1 : 0}:${spec.range ? 1 : 0}`
  const cached = assetCache.get(key)
  if (cached) return cached

  const profile = computeBezelProfile(spec.thickness, spec.bezel, spec.refractiveIndex)
  const maxDisp = Math.max(...profile.map((v) => Math.abs(v)), 1)

  const dispImg = new ImageData(bw, bh)
  new Uint32Array(dispImg.data.buffer).fill(0xff008080)
  const specImg = new ImageData(bw, bh)

  const halfW = bw / 2
  const halfH = bh / 2
  const lightX = Math.cos(Math.PI / 3)
  const lightY = Math.sin(Math.PI / 3)
  const rimWidth = (spec.range ? 1.25 : 2) * dpr

  for (let y = 0; y < bh; y++) {
    const py = y + 0.5 - halfH
    for (let x = 0; x < bw; x++) {
      const px = x + 0.5 - halfW
      const { dist, gx, gy } = roundedRectSdf(px, py, halfW, halfH, radius)
      if (dist > dpr || dist < -bezel) continue

      const fromEdge = Math.max(0, -dist)
      const edgeFade = dist > 0 ? Math.max(0, 1 - dist / dpr) : 1
      const dispFade = spec.range ? edgeFade * Math.min(1, fromEdge / (1.25 * dpr)) : edgeFade
      const ratio = Math.min(1, fromEdge / bezel)
      const idx = Math.min(profile.length - 1, Math.floor(ratio * profile.length))
      // SVG samples the source at the displaced coordinate. Bend toward the centre.
      // A shallow capsule keeps the track straight in the centre. Limit the
      // bend to the outer shoulder so the opposite edge never reflects it.
      const mag = spec.range ? -Math.pow(1 - ratio, 4) : -(profile[idx] ?? 0) / maxDisp

      const offset = (y * bw + x) * 4
      dispImg.data[offset] = Math.round(128 + gx * mag * 127 * dispFade)
      dispImg.data[offset + 1] = Math.round(128 + gy * mag * 127 * dispFade)
      dispImg.data[offset + 2] = 0
      dispImg.data[offset + 3] = 255

      if (fromEdge <= rimWidth) {
        const dot = Math.abs(gx * lightX - gy * lightY)
        const rimProfile = Math.sqrt(Math.max(0, 1 - Math.pow(1 - fromEdge / rimWidth, 2)))
        const coeff = dot * (1 - (fromEdge / rimWidth) * 0.65) * (0.45 + 0.55 * rimProfile)
        const color = 255
        specImg.data[offset] = color
        specImg.data[offset + 1] = color
        specImg.data[offset + 2] = color
        specImg.data[offset + 3] = Math.round(255 * coeff * edgeFade)
      }
    }
  }

  const asset: GlassAsset = {
    displacementUrl: imageDataToUrl(dispImg),
    specularUrl: imageDataToUrl(specImg),
    magnifyingUrl: spec.magnify ? generateMagnifyingUrl(bw, bh) : "",
    scale: spec.range ? h * 0.2 : 2 * maxDisp
  }

  if (assetCache.size >= MAX_CACHE) {
    const oldest = assetCache.keys().next().value
    if (oldest) assetCache.delete(oldest)
  }
  assetCache.set(key, asset)
  return asset
}

const SVG_NS = "http://www.w3.org/2000/svg"
let sharedDefs: SVGDefsElement | null = null

function getSharedDefs(): SVGDefsElement | null {
  if (typeof document === "undefined") return null
  if (sharedDefs && document.body.contains(sharedDefs)) return sharedDefs
  const svg = document.createElementNS(SVG_NS, "svg")
  svg.setAttribute("aria-hidden", "true")
  svg.setAttribute("color-interpolation-filters", "sRGB")
  svg.style.position = "fixed"
  svg.style.width = "0"
  svg.style.height = "0"
  svg.style.pointerEvents = "none"
  const defs = document.createElementNS(SVG_NS, "defs")
  svg.appendChild(defs)
  document.body.appendChild(svg)
  sharedDefs = defs
  return defs
}

function el(tag: string, attrs: Record<string, string | number>): SVGElement {
  const node = document.createElementNS(SVG_NS, tag)
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v))
  return node
}

export function supportsSvgBackdropFilter(): boolean {
  if (typeof window === "undefined" || typeof CSS === "undefined") return false
  const ua = navigator.userAgent
  const isChromium = /Chrome|Chromium|Edg\//.test(ua) && !/OPR|Firefox/.test(ua)
  return isChromium && CSS.supports("backdrop-filter", "url(#tact-lg)")
}

export function upsertLiquidGlassFilter(id: string, spec: LiquidGlassSpec): boolean {
  const defs = getSharedDefs()
  if (!defs) return false

  const assets = generateAssets(spec)
  if (!assets.displacementUrl) return false

  const existing = defs.querySelector(`#${CSS.escape(id)}`)
  const filter = el("filter", {
    id,
    x: "0",
    y: "0",
    width: spec.width,
    height: spec.height,
    filterUnits: "userSpaceOnUse"
  })

  let source = "SourceGraphic"
  if (spec.magnify && assets.magnifyingUrl) {
    filter.appendChild(
      el("feImage", {
        href: assets.magnifyingUrl,
        x: "0",
        y: "0",
        width: spec.width,
        height: spec.height,
        preserveAspectRatio: "none",
        result: "mag_map"
      })
    )
    filter.appendChild(
      el("feDisplacementMap", {
        in: "SourceGraphic",
        in2: "mag_map",
        scale: (spec.magnifyingScale ?? 12).toFixed(2),
        xChannelSelector: "R",
        yChannelSelector: "G",
        result: "magnified"
      })
    )
    source = "magnified"
  }

  let refractedInput = source
  if (spec.blur > 0.01) {
    filter.appendChild(
      el("feGaussianBlur", {
        in: source,
        stdDeviation: spec.blur.toFixed(2),
        result: "blurred"
      })
    )
    refractedInput = "blurred"
  }

  filter.appendChild(
    el("feImage", {
      href: assets.displacementUrl,
      x: "0",
      y: "0",
      width: spec.width,
      height: spec.height,
      preserveAspectRatio: "none",
      result: "disp_map"
    })
  )
  filter.appendChild(
    el("feDisplacementMap", {
      in: refractedInput,
      in2: "disp_map",
      scale: (assets.scale * spec.strength).toFixed(2),
      xChannelSelector: "R",
      yChannelSelector: "G",
      result: spec.range ? "bent" : "displaced"
    })
  )
  if (spec.range) {
    // Smooth the discrete sampling of feDisplacementMap before adding highlights.
    filter.appendChild(
      el("feGaussianBlur", {
        in: "bent",
        stdDeviation: 0.16,
        edgeMode: "duplicate",
        result: "displaced"
      })
    )
  }
  filter.appendChild(
    el("feColorMatrix", {
      in: "displaced",
      type: "saturate",
      values: spec.specularSaturation.toFixed(2),
      result: "displaced_saturated"
    })
  )
  filter.appendChild(
    el("feImage", {
      href: assets.specularUrl,
      x: "0",
      y: "0",
      width: spec.width,
      height: spec.height,
      preserveAspectRatio: "none",
      result: "spec_map"
    })
  )
  filter.appendChild(
    el("feComposite", {
      in: "displaced_saturated",
      in2: "spec_map",
      operator: "in",
      result: "specular_saturated"
    })
  )
  const transfer = el("feComponentTransfer", { in: "spec_map", result: "spec_faded" })
  transfer.appendChild(el("feFuncA", { type: "linear", slope: spec.specularOpacity.toFixed(2) }))
  filter.appendChild(transfer)
  filter.appendChild(
    el("feBlend", {
      in: "specular_saturated",
      in2: "displaced",
      mode: "normal",
      result: "with_saturation"
    })
  )
  filter.appendChild(
    el("feBlend", {
      in: "spec_faded",
      in2: "with_saturation",
      mode: "normal"
    })
  )

  if (existing) existing.replaceWith(filter)
  else defs.appendChild(filter)
  return true
}

export function removeLiquidGlassFilter(id: string): void {
  if (!sharedDefs) return
  sharedDefs.querySelector(`#${CSS.escape(id)}`)?.remove()
}
