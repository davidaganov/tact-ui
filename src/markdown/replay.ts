import {
  type InjectionKey,
  onBeforeUnmount,
  provide,
  ref,
  shallowRef,
  type ShallowRef,
  watch
} from "vue"
import { type Block, createReader } from "./parser"
import type { MarkdownPlugin } from "./types"

export const replayBlocks: InjectionKey<ShallowRef<Block[] | undefined>> = Symbol("markdownReplay")
type Step = "character" | "word" | "block"

const boundaries = (text: string, step: Step) => {
  if (step === "block") return Array.from(text.matchAll(/\n\s*\n|$/g), (m) => m.index + m[0].length)
  if (step === "word")
    return Array.from(text.matchAll(/\S+\s*|\s+/gu), (m) => m.index + m[0].length)
  const segments = new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(text)
  return Array.from(segments, (part) => part.index + part.segment.length)
}

// Keep the parsed structure intact. Only the last visible inline text token
// needs clipping. Formulas, fences and other non-text nodes appear atomically.
export const formattedFrames = (blocks: Block[], step: Step) => {
  const frames: (() => Block[])[] = []
  blocks.forEach((block, b) => {
    const start = frames.length
    if (step !== "block")
      block.tokens.forEach((token, t) => {
        if (token.type !== "inline") return
        const children = token.children ?? []
        children.forEach((child, c) => {
          if (child.nesting || child.type === "softbreak" || child.type === "hardbreak") return
          const text = child.content
          const marker =
            c === 0 && block.tokens[t - 2]?.type === "list_item_open"
              ? (text.match(/^\[([ xX])\]\s+/)?.[0] ?? "")
              : ""
          const atomic =
            child.type !== "text" || /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]$/i.test(text)
          const ends = atomic
            ? [text.length]
            : boundaries(text.slice(marker.length), step).map((n) => n + marker.length)
          for (const end of ends)
            frames.push(() => {
              const inline = children.slice(0, c + 1)
              if (end < text.length)
                inline[c] = Object.assign(Object.create(Object.getPrototypeOf(child)), child, {
                  content: text.slice(0, end)
                })
              const tokens = block.tokens.slice(0, t + 1)
              tokens[t] = Object.assign(Object.create(Object.getPrototypeOf(token)), token, {
                children: inline
              })
              return [...blocks.slice(0, b), { ...block, tokens }]
            })
        })
      })
    const complete = () => blocks.slice(0, b + 1)
    if (frames.length === start) frames.push(complete)
    else frames[frames.length - 1] = complete
  })
  return frames
}

interface Options {
  source: string
  plugins?: readonly MarkdownPlugin[]
  replayMode: "formatted" | "raw"
  replayStep: Step
  replaySpeed: number
}
export const useReplay = (props: Options, done: () => void) => {
  const blocks = shallowRef<Block[]>()
  provide(replayBlocks, blocks)
  const raw = ref<string>()
  const state = ref<"idle" | "playing" | "paused">("idle")
  let frame = 0
  let cursor = 0
  let last = 0
  let steps: (() => void)[] = []
  const reset = () => {
    if (frame) cancelAnimationFrame(frame)
    frame = 0
    steps = []
    cursor = 0
    raw.value = undefined
    blocks.value = undefined
    state.value = "idle"
  }
  const finish = () => {
    if (state.value === "idle") return
    reset()
    done()
  }
  const tick = (now: number) => {
    const speed = props.replaySpeed > 0 ? props.replaySpeed : 30
    const before = Math.floor(cursor)
    cursor += (Math.max(0, now - last) * speed) / 1000
    last = now
    if (cursor >= steps.length) return finish()
    if (Math.floor(cursor) !== before) steps[Math.floor(cursor)]()
    frame = requestAnimationFrame(tick)
  }
  const resume = () => {
    if (state.value !== "paused") return
    state.value = "playing"
    last = performance.now()
    frame = requestAnimationFrame(tick)
  }
  const pause = () => {
    if (state.value !== "playing") return
    cancelAnimationFrame(frame)
    state.value = "paused"
  }
  const replay = () => {
    reset()
    const source = props.source
    if (props.replayMode === "raw") {
      steps = boundaries(source, props.replayStep).map((end) => () => {
        raw.value = source.slice(0, end)
      })
    } else {
      const parsed = createReader()(source, !!props.plugins?.some((p) => p.math), true)
      steps = formattedFrames(parsed, props.replayStep).map((get) => () => {
        blocks.value = get()
      })
    }
    if (!steps.length) return done()
    steps[0]()
    state.value = "paused"
    resume()
  }
  watch(() => [props.source, props.replayStep, props.replayMode, props.plugins], reset)
  onBeforeUnmount(reset)
  return { raw, state, replay, pause, resume, finish }
}
