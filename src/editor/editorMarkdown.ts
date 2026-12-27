export const htmlToMarkdown = (html: string): string => {
  if (!html.trim()) return ""
  let text = html
  text = text.replace(/<h1[^>]*>([\s\S]*?)<\/h1>/gi, "# $1\n\n")
  text = text.replace(/<h2[^>]*>([\s\S]*?)<\/h2>/gi, "## $1\n\n")
  text = text.replace(/<h3[^>]*>([\s\S]*?)<\/h3>/gi, "### $1\n\n")
  text = text.replace(
    /<li[^>]*data-type="taskItem"[^>]*data-checked="true"[^>]*>[\s\S]*?<div[^>]*>([\s\S]*?)<\/div><\/li>/gi,
    "- [x] $1\n"
  )
  text = text.replace(
    /<li[^>]*data-type="taskItem"[^>]*>[\s\S]*?<div[^>]*>([\s\S]*?)<\/div><\/li>/gi,
    "- [ ] $1\n"
  )
  text = text.replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, "- $1\n")
  text = text.replace(/<\/?(?:ul|ol)[^>]*>/gi, "\n")
  text = text.replace(
    /<blockquote[^>]*>([\s\S]*?)<\/blockquote>/gi,
    (_, inner: string) =>
      inner
        .trim()
        .split("\n")
        .map((line) => `> ${line}`)
        .join("\n") + "\n\n"
  )
  text = text.replace(/<div[^>]*data-type="callout"[^>]*>([\s\S]*?)<\/div>/gi, "> [!NOTE] $1\n\n")
  text = text.replace(/<pre[^>]*><code[^>]*>([\s\S]*?)<\/code><\/pre>/gi, "```\n$1\n```\n\n")
  text = text.replace(/<img[^>]*src="([^"]*)"[^>]*alt="([^"]*)"[^>]*\/?>/gi, "![$2]($1)\n\n")
  text = text.replace(/<img[^>]*src="([^"]*)"[^>]*\/?>/gi, "![]($1)\n\n")
  text = text.replace(/<a[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi, "[$2]($1)")
  text = text.replace(/<(?:strong|b)[^>]*>([\s\S]*?)<\/(?:strong|b)>/gi, "**$1**")
  text = text.replace(/<(?:em|i)[^>]*>([\s\S]*?)<\/(?:em|i)>/gi, "*$1*")
  text = text.replace(/<(?:s|del|strike)[^>]*>([\s\S]*?)<\/(?:s|del|strike)>/gi, "~~$1~~")
  text = text.replace(/<code[^>]*>([\s\S]*?)<\/code>/gi, "`$1`")
  text = text.replace(/<hr[^>]*\/?>/gi, "\n---\n\n")
  text = text.replace(/<p[^>]*>([\s\S]*?)<\/p>/gi, "$1\n\n")
  text = text.replace(/<br\s*\/?>/gi, "\n")
  text = text.replace(/<[^>]+>/g, "")
  return text.replace(/\n{3,}/g, "\n\n").trim()
}

const formatInline = (line: string) =>
  line
    .replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1" />')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>')
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\*([^*]+)\*/g, "<em>$1</em>")
    .replace(/~~([^~]+)~~/g, "<s>$1</s>")
    .replace(/`([^`]+)`/g, "<code>$1</code>")

export const markdownToHtml = (markdown: string): string => {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n")
  const out: string[] = []
  let inList: "ul" | "task" | null = null
  let inCode = false
  let codeBuf: string[] = []

  const closeList = () => {
    if (inList) {
      out.push("</ul>")
      inList = null
    }
  }

  for (const raw of lines) {
    if (raw.trim().startsWith("```")) {
      closeList()
      if (inCode) {
        out.push(`<pre><code>${codeBuf.join("\n")}</code></pre>`)
        codeBuf = []
        inCode = false
      } else {
        inCode = true
      }
      continue
    }
    if (inCode) {
      codeBuf.push(raw)
      continue
    }

    const line = raw.trim()
    if (!line) {
      closeList()
      continue
    }

    if (line === "---") {
      closeList()
      out.push("<hr />")
      continue
    }

    const heading = line.match(/^(#{1,3})\s+(.+)$/)
    if (heading) {
      closeList()
      const level = heading[1]!.length
      out.push(`<h${level}>${formatInline(heading[2]!)}</h${level}>`)
      continue
    }

    const task = line.match(/^-\s+\[([ xX])\]\s+(.+)$/)
    if (task) {
      if (inList !== "task") {
        closeList()
        out.push('<ul data-type="taskList">')
        inList = "task"
      }
      const checked = task[1]!.toLowerCase() === "x"
      out.push(
        `<li data-type="taskItem" data-checked="${checked}"><div class="tact-task-content"><p>${formatInline(task[2]!)}</p></div></li>`
      )
      continue
    }

    const bullet = line.match(/^-\s+(.+)$/)
    if (bullet) {
      if (inList !== "ul") {
        closeList()
        out.push("<ul>")
        inList = "ul"
      }
      out.push(`<li><p>${formatInline(bullet[1]!)}</p></li>`)
      continue
    }

    closeList()
    if (line.startsWith("> [!NOTE]")) {
      out.push(`<div data-type="callout"><p>${formatInline(line.slice(9).trim())}</p></div>`)
      continue
    }
    if (line.startsWith("> ")) {
      out.push(`<blockquote><p>${formatInline(line.slice(2))}</p></blockquote>`)
      continue
    }

    out.push(`<p>${formatInline(line)}</p>`)
  }
  closeList()
  return out.join("")
}
