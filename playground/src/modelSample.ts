/**
 * Generates a compact, valid binary glTF 2.0 (.glb) colored octahedron (~1.8 KB)
 * with zero external textures or network dependencies.
 */
export const createSampleGlbBlob = (): Blob => {
  // 8 triangular faces of a regular octahedron (24 vertices with flat normals)
  const top = [0, 1, 0]
  const bot = [0, -1, 0]
  const r = [1, 0, 0]
  const l = [-1, 0, 0]
  const f = [0, 0, 1]
  const b = [0, 0, -1]

  const faces: [number[], number[], number[]][] = [
    [top, f, r],
    [top, r, b],
    [top, b, l],
    [top, l, f],
    [bot, r, f],
    [bot, b, r],
    [bot, l, b],
    [bot, f, l]
  ]

  const positions: number[] = []
  const normals: number[] = []

  for (const [a, c, d] of faces) {
    const ux = c[0]! - a[0]!
    const uy = c[1]! - a[1]!
    const uz = c[2]! - a[2]!
    const vx = d[0]! - a[0]!
    const vy = d[1]! - a[1]!
    const vz = d[2]! - a[2]!
    let nx = uy * vz - uz * vy
    let ny = uz * vx - ux * vz
    let nz = ux * vy - uy * vx
    const len = Math.hypot(nx, ny, nz) || 1
    nx /= len
    ny /= len
    nz /= len
    for (const p of [a, c, d]) {
      positions.push(p[0]!, p[1]!, p[2]!)
      normals.push(nx, ny, nz)
    }
  }

  const posBytes = new Float32Array(positions)
  const normBytes = new Float32Array(normals)
  const binLength = posBytes.byteLength + normBytes.byteLength
  const binPadded = Math.ceil(binLength / 4) * 4
  const binBuf = new Uint8Array(binPadded)
  binBuf.set(new Uint8Array(posBytes.buffer), 0)
  binBuf.set(new Uint8Array(normBytes.buffer), posBytes.byteLength)

  const gltf = {
    asset: { version: "2.0", generator: "TactUI Sample GLB" },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ mesh: 0, name: "Prism" }],
    materials: [
      {
        name: "Cobalt",
        pbrMetallicRoughness: {
          baseColorFactor: [0.22, 0.48, 0.92, 1.0],
          metallicFactor: 0.35,
          roughnessFactor: 0.35
        }
      }
    ],
    meshes: [
      {
        primitives: [
          {
            attributes: { POSITION: 0, NORMAL: 1 },
            material: 0
          }
        ]
      }
    ],
    buffers: [{ byteLength: binLength }],
    bufferViews: [
      { buffer: 0, byteOffset: 0, byteLength: posBytes.byteLength, target: 34962 },
      {
        buffer: 0,
        byteOffset: posBytes.byteLength,
        byteLength: normBytes.byteLength,
        target: 34962
      }
    ],
    accessors: [
      {
        bufferView: 0,
        componentType: 5126,
        count: 24,
        type: "VEC3",
        min: [-1, -1, -1],
        max: [1, 1, 1]
      },
      {
        bufferView: 1,
        componentType: 5126,
        count: 24,
        type: "VEC3"
      }
    ]
  }

  const jsonRaw = new TextEncoder().encode(JSON.stringify(gltf))
  const jsonPadded = Math.ceil(jsonRaw.byteLength / 4) * 4
  const totalLength = 12 + 8 + jsonPadded + 8 + binPadded
  const glb = new ArrayBuffer(totalLength)
  const view = new DataView(glb)
  const bytes = new Uint8Array(glb)

  // GLB Header
  view.setUint32(0, 0x46546c67, true) // "glTF"
  view.setUint32(4, 2, true)
  view.setUint32(8, totalLength, true)

  // JSON Chunk
  view.setUint32(12, jsonPadded, true)
  view.setUint32(16, 0x4e4f534a, true) // "JSON"
  bytes.set(jsonRaw, 20)
  for (let i = jsonRaw.byteLength; i < jsonPadded; i++) bytes[20 + i] = 0x20

  // BIN Chunk
  const binChunkOffset = 20 + jsonPadded
  view.setUint32(binChunkOffset, binPadded, true)
  view.setUint32(binChunkOffset + 4, 0x004e4942, true) // "BIN\0"
  bytes.set(binBuf, binChunkOffset + 8)

  return new Blob([glb], { type: "model/gltf-binary" })
}
