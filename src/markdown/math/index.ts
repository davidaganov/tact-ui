import katex from "katex"
import { h } from "vue"

export const markdownMath = {
  math(formula: string, display: boolean) {
    try {
      // Only KaTeX output enters this HTML sink. User HTML is never passed through.
      const innerHTML = katex.renderToString(formula, {
        displayMode: display,
        trust: false,
        maxExpand: 500,
        maxSize: 20,
        throwOnError: true
      })
      return h("span", { class: display ? "block overflow-x-auto" : undefined, innerHTML })
    } catch {
      const delimiter = display ? "$$" : "$"
      return h("code", delimiter + formula + delimiter)
    }
  }
}
