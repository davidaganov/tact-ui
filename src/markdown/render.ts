import type { Token } from "markdown-it"
import { h, type VNodeChild } from "vue"
import TactCopyButton from "../components/ui/TactCopyButton.vue"
import type { Block } from "./parser"
import type { MarkdownCode, MarkdownHeading, MarkdownLink, MarkdownPlugin } from "./types"

export const outline = (blocks: Block[], prefix: string) => {
  const ids = new Set<string>()
  const headings: MarkdownHeading[] = []
  const anchors = new Map<Token, string>()
  for (const { tokens } of blocks)
    tokens.forEach((token, i) => {
      if (token.type !== "heading_open") return
      const label = tokens[i + 1].children?.map((child) => child.content).join("") ?? ""
      const slug =
        label
          .toLowerCase()
          .normalize("NFC")
          .replace(/[^\p{L}\p{N}_-]+/gu, "-")
          .replace(/^-+|-+$/g, "") || "section"
      const base = prefix + slug
      let id = base
      let suffix = 2
      while (ids.has(id)) id = base + "-" + suffix++
      ids.add(id)
      anchors.set(token, id)
      headings.push({ id, label, depth: Number(token.tag.slice(1)) })
    })
  return { headings, anchors }
}

interface Context {
  anchors: Map<Token, string>
  prefix: string
  showCodeCopy: boolean
  showCodeLanguage: boolean
  plugins?: readonly MarkdownPlugin[]
  code?: (value: MarkdownCode) => VNodeChild
  link?: (value: MarkdownLink) => VNodeChild
}

const taskMarker = /^\[([ xX])\]\s+/

const fence = (token: Token, closed: boolean, ctx: Context) => {
  const block = { code: token.content, lang: token.info.trim().split(/\s+/)[0], closed }
  if (ctx.code) return ctx.code(block)
  for (const plugin of ctx.plugins ?? []) {
    const result = plugin.block?.(block)
    if (result != null) return result
  }
  const language = ctx.showCodeLanguage ? block.lang : ""
  const copy = ctx.showCodeCopy
    ? h(TactCopyButton, { value: block.code, iconOnly: true, size: "xs", variant: "ghost" })
    : null
  const code = h(
    "pre",
    {
      class: "min-w-0 flex-1 overflow-x-auto",
      style: { margin: 0, border: 0, background: "transparent", borderRadius: 0 }
    },
    [h("code", { class: "block text-start leading-relaxed", dir: "ltr" }, block.code)]
  )
  return h(
    "div",
    {
      class:
        "my-3 min-w-0 overflow-hidden rounded-(--ui-radius-md) border border-border-200 bg-surface-100"
    },
    [
      language
        ? h(
            "div",
            {
              class:
                "flex items-center justify-between gap-2 border-b border-border-200 bg-surface py-1 ps-4 pe-1"
            },
            [
              h(
                "span",
                {
                  class:
                    "flex min-h-(--ui-control-h-xs) min-w-0 items-center text-xs font-medium text-fg-700"
                },
                [h("span", { class: "truncate" }, language)]
              ),
              copy
            ]
          )
        : null,
      language || !copy
        ? code
        : h("div", { class: "flex items-start" }, [
            code,
            h("div", { class: "shrink-0 pe-1 pt-1" }, copy)
          ])
    ]
  )
}

export const renderBlock = (block: Block, ctx: Context) => {
  const render = (tokens: Token[]) => {
    let cursor = 0
    const children = (): VNodeChild[] => {
      const nodes: VNodeChild[] = []
      while (cursor < tokens.length) {
        const index = cursor++
        const t = tokens[index]
        if (t.nesting === -1) break
        const content = t.nesting === 1 ? children() : []
        if (t.hidden) {
          nodes.push(...content)
          continue
        }
        if (t.type === "inline") {
          const inline = t.children ?? []
          const parent = tokens[index - 2]?.type
          const first = inline[0]?.content ?? ""
          const task = parent === "list_item_open" && first.match(taskMarker)
          const note =
            parent === "blockquote_open" &&
            first.match(/^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]$/i)
          if (task) {
            nodes.push(
              h(
                "span",
                {
                  class:
                    "inline-grid max-w-full grid-cols-[auto_minmax(0,1fr)] items-start gap-2 align-top"
                },
                [
                  h("span", { class: "flex h-[1lh] items-center" }, [
                    h("input", {
                      type: "checkbox",
                      disabled: true,
                      checked: task[1] !== " ",
                      "aria-label": t.content.slice(task[0].length)
                    })
                  ]),
                  h("span", [first.slice(task[0].length), ...render(inline.slice(1))])
                ]
              )
            )
          } else if (note) {
            nodes.push(
              h("strong", { class: "block text-fg-700" }, note[1]),
              ...render(inline.slice(1))
            )
          } else nodes.push(...render(inline))
          continue
        }
        if (t.type.startsWith("footnote_")) {
          const n = Number(t.meta?.id) + 1
          const id = ctx.prefix + "fn-" + n
          const ref = id + "-ref-" + Number(t.meta?.subId ?? 0)
          if (t.type === "footnote_block_open")
            nodes.push(h("ol", { class: "border-t border-border-200" }, content))
          if (t.type === "footnote_open") nodes.push(h("li", { id, tabindex: -1 }, content))
          if (t.type === "footnote_ref")
            nodes.push(h("sup", [h("a", { id: ref, href: "#" + id }, String(n))]))
          if (t.type === "footnote_anchor") nodes.push(h("a", { href: "#" + ref }, "↩ " + n))
          continue
        }
        switch (t.type) {
          case "text":
            nodes.push(t.content)
            break
          case "softbreak":
            nodes.push("\n")
            break
          case "hardbreak":
            nodes.push(h("br"))
            break
          case "hr":
            nodes.push(h("hr"))
            break
          case "formula":
            nodes.push(ctx.plugins?.find((p) => p.math)?.math?.(t.content, t.markup === "$$"))
            break
          case "code_inline":
            nodes.push(h("code", t.content))
            break
          case "fence":
          case "code_block":
            nodes.push(fence(t, block.closed, ctx))
            break
          case "image":
            nodes.push(h("img", { alt: t.content, src: t.attrGet("src"), loading: "lazy" }))
            break
          case "link_open": {
            const href = String(t.attrGet("href") ?? "")
            nodes.push(
              ctx.link?.({ href, children: content }) ??
                h("a", { href, title: t.attrGet("title") }, content)
            )
            break
          }
          case "heading_open":
            nodes.push(h(t.tag, { id: ctx.anchors.get(t), tabindex: -1 }, content))
            break
          case "table_open":
            nodes.push(h("div", { class: "overflow-x-auto" }, [h("table", content)]))
            break
          case "list_item_open": {
            const task =
              tokens[index + 1]?.type === "paragraph_open" &&
              taskMarker.test(tokens[index + 2]?.children?.[0]?.content ?? "")
            nodes.push(h("li", task ? { style: { listStyle: "none" } } : null, content))
            break
          }
          case "ordered_list_open":
            nodes.push(h("ol", { start: t.attrGet("start") }, content))
            break
          case "td_open":
          case "th_open":
            nodes.push(h(t.tag, { style: t.attrGet("style") }, content))
            break
          default:
            if (t.tag) nodes.push(h(t.tag, content))
        }
      }
      return nodes
    }
    return children()
  }
  return render(block.tokens)
}
