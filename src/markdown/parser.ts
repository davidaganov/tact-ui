import MarkdownIt, { type Token } from "markdown-it"
import footnote from "markdown-it-footnote"

const createParser = (math: boolean) => {
  const md = new MarkdownIt({ html: false, linkify: true }).use(footnote)
  md.validateLink = (url) =>
    !Array.from(url).some((c) => c.charCodeAt(0) <= 32) &&
    (!/^[^/?#]*:/.test(url) || /^(https?|mailto|tel):/i.test(url))
  if (math)
    md.inline.ruler.before("escape", "formula", (state, silent) => {
      const start = state.pos
      if (state.src[start] !== "$") return false
      const marker = state.src.startsWith("$$", start) ? "$$" : "$"
      const end = state.src.indexOf(marker, start + marker.length)
      if (end <= start + marker.length || end >= state.posMax) return false
      const formula = state.src.slice(start + marker.length, end)
      if (marker === "$" && (/^\s|\s$|\n/.test(formula) || /\d/.test(state.src[end + 1] ?? "")))
        return false
      if (!silent) {
        const token = state.push("formula", "", 0)
        token.markup = marker
        token.content = formula
      }
      state.pos = end + marker.length
      return true
    })
  return md
}
const plain = createParser(false)
const formulas = createParser(true)

export interface Block {
  tokens: Token[]
  closed: boolean
}

const parse = (source: string, math: boolean) => {
  const lines = source.split(/\r\n?|\n/)
  const tokens = (math ? formulas : plain).parse(source, {})
  const blocks: Block[] = []
  let start = 0
  let depth = 0
  for (const [index, token] of tokens.entries()) {
    depth += token.nesting
    if (depth !== 0) continue
    let closed = true
    if (token.type === "fence" && token.map) {
      const [first, last] = token.map
      const line = lines[last - 1]?.trim() ?? ""
      closed =
        last > first + 1 &&
        line.startsWith(token.markup) &&
        [...line].every((c) => c === token.markup[0])
    }
    blocks.push({ tokens: tokens.slice(start, index + 1), closed })
    start = index + 1
  }
  return blocks
}

// Only commit paragraphs separated by empty lines. References, lists, fences
// and other cross-block constructs always go through the complete parser.
export const createReader = () => {
  let prefix = ""
  let stable: Block[] = []
  let previousMath = false
  return (source: string, math: boolean, finished: boolean) => {
    const incremental =
      !finished && !/(?:^|\n)[ \t]*(?:[#*>+~_\x60\-=]|\d+[.)])|[[\]\r|]/.test(source)
    if (!incremental || previousMath !== math || !source.startsWith(prefix)) {
      prefix = ""
      stable = []
    }
    previousMath = math
    if (!incremental) return parse(source, math)
    const boundary = source.lastIndexOf("\n\n")
    if (boundary >= prefix.length) {
      stable = stable.concat(parse(source.slice(prefix.length, boundary + 2), math))
      prefix = source.slice(0, boundary + 2)
    }
    return stable.concat(parse(source.slice(prefix.length), math))
  }
}
