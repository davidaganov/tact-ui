import type { JSONContent } from "@tiptap/vue-3"

type Mark = NonNullable<JSONContent["marks"]>[number]

const LETTER = "\\p{L}\\p{N}"
// A list that may begin right after a line of text
const LIST_START = /^\s{0,3}(?:[-*+]|1[.)])[ \t]+\S/
const DELIMITER_ROW = /^\s*\|?\s*:?-+:?\s*(?:\|\s*:?-+:?\s*)*\|?\s*$/

// Document to Markdown

const DELIMITERS: Record<string, [open: string, close: string]> = {
  bold: ["**", "**"],
  italic: ["*", "*"],
  strike: ["~~", "~~"],
  // Markdown has no underline
  underline: ["<u>", "</u>"]
}

// An underscore inside a word marks nothing
const LOOSE_UNDERSCORE = new RegExp(`(?<![${LETTER}])_|_(?![${LETTER}])`, "gu")

const escapeText = (text: string) =>
  text
    .replaceAll("\n", " ")
    .replace(/[\\`*~[\]]/g, "\\$&")
    .replace(LOOSE_UNDERSCORE, "\\_")
    .replace(/<(?=[a-z/!])/gi, "\\<")
    .replace(/&(?=#?\w+;)/g, "\\&")

// The beginning of a line would turn the text into a heading, a list, a quote or a table
const escapeLineStart = (line: string) =>
  DELIMITER_ROW.test(line)
    ? line.replace("-", "\\-")
    : line
        .replace(/^(\s*)([-+>]|#{1,6})(?=\s|$)/, "$1\\$2")
        .replace(/^(\s*)>/, "$1\\>")
        .replace(/^(\s*\d{1,9})([.)])(?=\s|$)/, "$1\\$2")

const destination = (url: string) =>
  /[\s()<>]/.test(url) ? `<${url.replace(/[<>\n]/g, encodeURIComponent)}>` : url

const wrapInline = (mark: Mark, inner: string) => {
  if (mark.type === "link") {
    const title = mark.attrs?.title
      ? ` "${String(mark.attrs.title).replaceAll('"', "&quot;")}"`
      : ""
    return `[${inner}](${destination(String(mark.attrs?.href ?? ""))}${title})`
  }
  const [open, close] = DELIMITERS[mark.type]!
  // `** text **` is not bold, so the spaces go outside
  const [, before = "", body = "", after = ""] = /^(\s*)([\s\S]*?)(\s*)$/.exec(inner) ?? []
  return body ? before + open + body + close + after : inner
}

const serializeCode = (text: string) => {
  const longest = Math.max(0, ...Array.from(text.matchAll(/`+/g), ([run]) => run.length))
  const fence = "`".repeat(longest + 1)
  const pad = /^`|`$|^ .* $/.test(text) ? " " : ""
  return fence + pad + text + pad + fence
}

const isSameMark = (a: Mark, b: Mark) =>
  a.type === b.type && (a.type !== "link" || a.attrs?.href === b.attrs?.href)

const serializeInline = (nodes: JSONContent[] = []): string => {
  let result = ""
  for (let start = 0; start < nodes.length;) {
    const node = nodes[start]!
    const marks = node.marks ?? []
    if (marks.some(({ type }) => type === "code")) {
      result += serializeCode(node.text ?? "")
      start++
      continue
    }

    // The mark that goes on for the longest is the outer one, so that the delimiters nest
    let outer: Mark | undefined
    let end = start
    for (const mark of marks) {
      if (mark.type !== "link" && !DELIMITERS[mark.type]) continue
      let next = start + 1
      while (nodes[next]?.marks?.some((other) => isSameMark(mark, other))) next++
      if (next > end) [outer, end] = [mark, next]
    }
    if (!outer) {
      result += node.type === "hardBreak" ? "\n" : escapeText(node.text ?? "")
      start++
      continue
    }

    const wrapped = outer
    const inner = nodes.slice(start, end).map((item) => ({
      ...item,
      marks: item.marks?.filter((mark) => !isSameMark(mark, wrapped))
    }))
    // `!` in front of a link would make an image of it
    if (wrapped.type === "link") result = result.replace(/!$/, "\\!")
    result += wrapInline(wrapped, serializeInline(inner))
    start = end
  }
  return result
}

const serializeLine = (nodes?: JSONContent[]) => serializeInline(nodes).replaceAll("\n", "<br>")

const indent = (text: string, size: number) => text.replace(/\n(?=[^\n])/g, "\n" + " ".repeat(size))

const LISTS = ["bulletList", "orderedList", "taskList"]

const serializeList = (list: JSONContent, isAlternate: boolean) =>
  (list.content ?? [])
    .map((item, index) => {
      const isOrdered = list.type === "orderedList"
      const number = Number(list.attrs?.start ?? 1) + index
      const delimiter = isAlternate ? ")" : "."
      const bullet = isAlternate ? "*" : "-"
      const marker = `${isOrdered ? number + delimiter : bullet} `
      const box = list.type === "taskList" ? `[${item.attrs?.checked ? "x" : " "}] ` : ""
      return (marker + box + indent(serializeBlocks(item.content, true), marker.length)).trimEnd()
    })
    .join("\n")

const serializeTable = (table: JSONContent) => {
  const rows = (table.content ?? []).map((row) =>
    (row.content ?? []).map((cell) => serializeLine(cell.content).replaceAll("|", "\\|"))
  )
  const width = Math.max(1, ...rows.map((row) => row.length))
  const lines = rows.map(
    (row) => `| ${Array.from({ length: width }, (_, i) => row[i] ?? "").join(" | ")} |`
  )
  lines.splice(1, 0, `|${" --- |".repeat(width)}`)
  return lines.join("\n")
}

const serializeCodeBlock = (node: JSONContent) => {
  const text = (node.content ?? []).map((child) => child.text ?? "").join("")
  const longest = Math.max(2, ...Array.from(text.matchAll(/`+/g), ([run]) => run.length))
  const fence = "`".repeat(longest + 1)
  return `${fence}${node.attrs?.language ?? ""}\n${text}\n${fence}`
}

const quote = (text: string) => text.replace(/^/gm, "> ").replace(/^> $/gm, ">")

const serializeBlock = (node: JSONContent, isAlternate: boolean): string => {
  switch (node.type) {
    case "paragraph":
      return serializeInline(node.content).split("\n").map(escapeLineStart).join("\n")
    case "heading":
      return `${"#".repeat(Number(node.attrs?.level ?? 1))} ${serializeLine(node.content).replace(/#+$/, "\\$&")}`
    case "bulletList":
    case "orderedList":
    case "taskList":
      return serializeList(node, isAlternate)
    case "blockquote":
      return quote(serializeBlocks(node.content))
    case "callout":
      return quote(`[!NOTE]\n${serializeBlocks(node.content)}`)
    case "codeBlock":
      return serializeCodeBlock(node)
    case "horizontalRule":
      return "---"
    case "image": {
      const alt = String(node.attrs?.alt ?? "").replace(/[\\[\]]/g, "\\$&")
      return `![${alt.replaceAll("\n", " ")}](${destination(String(node.attrs?.src ?? ""))})`
    }
    case "simpleTable":
      return serializeTable(node)
    default:
      return serializeBlocks(node.content)
  }
}

const serializeBlocks = (nodes: JSONContent[] = [], isListItem = false) => {
  const isList = (node?: JSONContent) => LISTS.includes(node?.type ?? "")
  let isAlternate = false
  return nodes.reduce((result, node, index) => {
    // Two lists in a row need different markers, otherwise they become one
    isAlternate = isList(node) && isList(nodes[index - 1]) && !isAlternate
    // An empty line of the editor would disappear
    const isEmptyItem = isListItem && nodes.length === 1
    const text = serializeBlock(node, isAlternate) || (isEmptyItem ? "" : "<br>")
    if (!index) return text
    // A nested list follows its text at once, unless it would be read as more of that text
    const isNested = isListItem && index === 1 && LIST_START.test(text)
    return result + (isNested ? "\n" : "\n\n") + text
  }, "")
}

export const docToMarkdown = (doc: JSONContent) =>
  serializeBlocks(doc.content).replace(/(?:(?:^|\n\n)<br>)+$/, "")

// Markdown to HTML

// Entities stay, everything else that means something in HTML becomes plain text
const escapeHtml = (text: string) =>
  text
    .replace(/&(?!(?:#\d{1,7}|#x[\da-f]{1,6}|[a-z][\da-z]{1,31});)/gi, "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")

const escapeCode = (text: string) => escapeHtml(text.replaceAll("&", "&amp;"))

interface Delimiter {
  char: string
  length: number
  size: number
  canOpen: boolean
  canClose: boolean
  opened: string
  closed: string
}

const matchAt = (pattern: RegExp, source: string, index: number) => {
  pattern.lastIndex = index
  return pattern.exec(source)
}

const PLAIN = /(?:[^\s\\`*_~<[!]+| +(?![ \n]))+/y
const ESCAPED = /\\([!-/:-@[-`{-~])/y
const CODE = /(`+)(?!`)([\s\S]*?[^`])\1(?!`)/y
const BACKTICKS = /`+/y
const LINE_BREAK = /(?: +|\\)?\n\s*|<br\s*\/?>/iy
const UNDERLINE = /<\/?u>/iy
const TARGET = /\(\s*(?:<([^<>\n]*)>|((?:[^\s()]|\([^\s()]*\))*))(?:\s+"([^"]*)")?\s*\)/y
const EMPHASIS = /\*+|_+|~~(?!~)/y
const IS_LETTER = new RegExp(`[${LETTER}]`, "u")

// The closing bracket of every opening one
const pairBrackets = (source: string) => {
  const pairs = new Map<number, number>()
  const open: number[] = []
  for (let i = 0; i < source.length; i++) {
    const char = source[i]
    if (char === "\\") i++
    else if (char === "`") {
      i += (matchAt(CODE, source, i) ?? matchAt(BACKTICKS, source, i)!)[0].length - 1
    } else if (char === "[") open.push(i)
    else if (char === "]" && open.length) pairs.set(open.pop()!, i)
  }
  return pairs
}

// The algorithm of CommonMark, except that punctuation next to a delimiter does not matter
const pairDelimiters = (delimiters: Delimiter[]) => {
  // Where a search has already found nothing
  const searched = new Map<string, number>()
  delimiters.forEach((closer, index) => {
    const kind = [closer.char, closer.size % 3, closer.canOpen].join()
    while (closer.canClose && closer.length) {
      const bottom = searched.get(kind) ?? 0
      let at = index - 1
      while (at >= bottom) {
        const opener = delimiters[at]!
        const isOdd =
          (opener.canClose || closer.canOpen) &&
          (opener.size + closer.size) % 3 === 0 &&
          (opener.size % 3 !== 0 || closer.size % 3 !== 0)
        if (opener.char === closer.char && opener.canOpen && opener.length && !isOdd) break
        at--
      }
      if (at < bottom) {
        searched.set(kind, index)
        return
      }

      const opener = delimiters[at]!
      const size = Math.min(2, opener.length, closer.length)
      const tag = closer.char === "~" ? "s" : size === 2 ? "strong" : "em"
      opener.opened = `<${tag}>${opener.opened}`
      closer.closed += `</${tag}>`
      opener.length -= size
      closer.length -= size
      for (const between of delimiters.slice(at + 1, index))
        between.canOpen = between.canClose = false
    }
  })
}

const parseInline = (source: string, isInLink = false): string => {
  const pieces: (string | Delimiter)[] = []
  const brackets = pairBrackets(source)
  let text = ""
  const add = (piece: string | Delimiter) => {
    if (text) pieces.push(escapeHtml(text))
    text = ""
    pieces.push(piece)
  }

  for (let i = 0; i < source.length;) {
    const char = source[i]!
    let match: RegExpExecArray | null

    if ((match = matchAt(PLAIN, source, i))) {
      text += match[0]
    } else if ((match = matchAt(LINE_BREAK, source, i))) {
      add("<br>")
    } else if ((match = matchAt(ESCAPED, source, i))) {
      add(match[1] === "&" ? "&amp;" : escapeHtml(match[1]!))
    } else if ((match = matchAt(CODE, source, i))) {
      const code = match[2]!.replaceAll("\n", " ")
      add(`<code>${escapeCode(/^ .*[^ ].* $/.test(code) ? code.slice(1, -1) : code)}</code>`)
    } else if ((match = matchAt(BACKTICKS, source, i))) {
      text += match[0]
    } else if ((match = matchAt(UNDERLINE, source, i))) {
      add(match[0].toLowerCase())
    } else if ((match = matchAt(EMPHASIS, source, i))) {
      const [before = " ", after = " "] = [source[i - 1], source[i + match[0].length]]
      const isWord = char === "_"
      add({
        char,
        length: match[0].length,
        size: match[0].length,
        canOpen: !/\s/.test(after) && !(isWord && IS_LETTER.test(before)),
        canClose: !/\s/.test(before) && !(isWord && IS_LETTER.test(after)),
        opened: "",
        closed: ""
      })
    } else {
      const isImage = char === "!" && source[i + 1] === "["
      const open = isImage ? i + 1 : i
      const close = isImage || (char === "[" && !isInLink) ? (brackets.get(open) ?? 0) : 0
      const target = close ? matchAt(TARGET, source, close + 1) : null
      if (!target) {
        text += char
        i++
        continue
      }
      const label = source.slice(open + 1, close)
      const url = escapeHtml(target[1] ?? target[2] ?? "")
      const title = target[3] ? ` title="${escapeHtml(target[3])}"` : ""
      if (isImage) {
        const alt = escapeHtml(label.replace(/\\([!-/:-@[-`{-~])/g, "$1"))
        add(`<img src="${url}" alt="${alt}">`)
      } else {
        add(`<a href="${url}"${title}>${parseInline(label, true)}</a>`)
      }
      i = close + 1 + target[0].length
      continue
    }
    i += match[0].length
  }
  if (text) pieces.push(escapeHtml(text))

  pairDelimiters(pieces.filter((piece) => typeof piece !== "string"))
  return pieces
    .map((piece) =>
      typeof piece === "string"
        ? piece
        : piece.closed + piece.char.repeat(piece.length) + piece.opened
    )
    .join("")
}

const FENCE = /^\s{0,3}(`{3,}|~{3,})\s*([^\s`]*)[^`]*$/
const HEADING = /^\s{0,3}(#{1,6})(?:\s+(.*?))?(?:\s+#+)?\s*$/
const RULE = /^\s{0,3}([-*_])(?:\s*\1){2,}\s*$/
const QUOTE = /^\s{0,3}> ?/
const LIST_ITEM = /^(\s*)([-*+]|\d{1,9}[.)])(?:(\s+)(.*))?$/
const TASK = /^\[([ x])\](?:\s+|$)/i
const CALLOUT = /^\[!\w+\]\s*/

const isBlank = (line: string | undefined) => !line?.trim()

const columnsOf = (whitespace: string) => whitespace.replaceAll("\t", "    ").length
const indentOf = (line: string) => columnsOf(/^\s*/.exec(line)![0])

const removeIndent = (line: string, columns: number) => {
  let index = 0
  for (let left = columns; left > 0 && /[ \t]/.test(line[index] ?? ""); index++) {
    left -= line[index] === "\t" ? 4 : 1
  }
  return line.slice(index)
}

const splitRow = (line: string) => {
  const cells = line
    .trim()
    .replace(/^\|/, "")
    .split(/(?<!\\)\|/)
  if (cells.length > 1 && isBlank(cells.at(-1))) cells.pop()
  return cells.map((cell) => cell.replaceAll("\\|", "|").trim())
}

const isTable = (line: string, next = "") =>
  (line.includes("|") || next.includes("|")) &&
  DELIMITER_ROW.test(next) &&
  splitRow(line).length === splitRow(next).length

const listType = (line: string) => {
  const match = LIST_ITEM.exec(line)
  if (!match || RULE.test(line)) return null
  const marker = match[2]!
  if (/\d/.test(marker)) return "ol" + marker.at(-1)
  return (TASK.test(match[4] ?? "") ? "task" : "ul") + marker
}

const endsParagraph = (line: string, next?: string) =>
  [FENCE, HEADING, RULE, QUOTE].some((pattern) => pattern.test(line)) ||
  LIST_START.test(line) ||
  isTable(line, next)

const parseList = (lines: string[], start: number) => {
  const type = listType(lines[start]!)!
  const items: string[] = []
  let i = start
  while (i < lines.length && listType(lines[i]!) === type) {
    const [, before = "", marker = "", gap = " ", rest = ""] = LIST_ITEM.exec(lines[i]!)!
    const base = columnsOf(before)
    const content = [rest.replace(type.startsWith("task") ? TASK : /^$/, "")]
    for (i++; i < lines.length; i++) {
      let next = i
      while (next < lines.length && isBlank(lines[next])) next++
      // Two columns are enough to belong to the item, most people do not count the marker
      if (next === lines.length || indentOf(lines[next]!) < base + 2) break
      content.push(removeIndent(lines[i]!, base + marker.length + Math.min(gap.length, 4)))
    }
    const checked = /^\[x/i.test(rest)
    const attributes = type.startsWith("task")
      ? ` data-type="taskItem" data-checked="${checked}"`
      : ""
    const inner = parseBlocks(content)
    // The editor wants a paragraph at the beginning of every item
    items.push(`<li${attributes}>${inner.startsWith("<p>") ? "" : "<p></p>"}${inner}</li>`)

    // Items may be separated by empty lines
    let next = i
    while (next < lines.length && isBlank(lines[next])) next++
    if (next < lines.length && listType(lines[next]!) === type) i = next
  }

  const first = parseInt(LIST_ITEM.exec(lines[start]!)![2]!)
  const [tag, attributes] = type.startsWith("ol")
    ? ["ol", first === 1 ? "" : ` start="${first}"`]
    : ["ul", type.startsWith("task") ? ' data-type="taskList"' : ""]
  return { html: `<${tag}${attributes}>${items.join("")}</${tag}>`, end: i }
}

const parseBlocks = (lines: string[]): string => {
  let html = ""
  for (let i = 0; i < lines.length;) {
    const line = lines[i]!
    let match: RegExpExecArray | null

    if (isBlank(line)) {
      i++
    } else if ((match = FENCE.exec(line))) {
      const fence = match[1]!
      let end = i + 1
      while (
        end < lines.length &&
        !(
          lines[end]!.trim().length >= fence.length && !lines[end]!.trim().replaceAll(fence[0]!, "")
        )
      )
        end++
      const language = match[2] ? ` class="language-${escapeHtml(match[2])}"` : ""
      const code = escapeCode(lines.slice(i + 1, end).join("\n"))
      html += `<pre><code${language}>${code}</code></pre>`
      i = end + 1
    } else if ((match = HEADING.exec(line))) {
      const tag = "h" + match[1]!.length
      html += `<${tag}>${parseInline(match[2] ?? "")}</${tag}>`
      i++
    } else if (RULE.test(line)) {
      html += "<hr>"
      i++
    } else if (QUOTE.test(line)) {
      const content: string[] = []
      while (i < lines.length && QUOTE.test(lines[i]!)) content.push(lines[i++]!.replace(QUOTE, ""))
      const isCallout = CALLOUT.test(content[0]!)
      if (isCallout) content[0] = content[0]!.replace(CALLOUT, "")
      const inner = parseBlocks(content) || "<p></p>"
      html += isCallout
        ? `<div data-type="callout">${inner}</div>`
        : `<blockquote>${inner}</blockquote>`
    } else if (listType(line)) {
      const list = parseList(lines, i)
      html += list.html
      i = list.end
    } else if (isTable(line, lines[i + 1])) {
      const header = splitRow(line)
      const rows = [header]
      for (i += 2; i < lines.length && lines[i]!.includes("|"); i++) rows.push(splitRow(lines[i]!))
      html += `<table><tbody>${rows
        .map((row, index) => {
          const tag = index ? "td" : "th"
          const cells = header.map((_, at) => `<${tag}>${parseInline(row[at] ?? "")}</${tag}>`)
          return `<tr>${cells.join("")}</tr>`
        })
        .join("")}</tbody></table>`
    } else {
      const paragraph = [line.trimStart()]
      for (i++; i < lines.length && !isBlank(lines[i]); i++) {
        if (endsParagraph(lines[i]!, lines[i + 1])) break
        paragraph.push(lines[i]!)
      }
      const content = parseInline(paragraph.join("\n").trimEnd())
      if (content === "<br>") html += "<p></p>"
      else html += /^<img [^>]*>$/.test(content) ? content : `<p>${content}</p>`
    }
  }
  return html
}

export const markdownToHtml = (markdown: string) =>
  parseBlocks(markdown.replace(/\r\n?/g, "\n").split("\n"))
