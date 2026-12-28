/** Excel would run a text like `=HYPERLINK(…)`. A signed number, also a phone number, stays. */
const FORMULA = /^(?:[=@\t\r]|[+-](?![\d\s().,%/-]*$))/

const escapeCell = (value: unknown): string => {
  const text = value == null ? "" : String(value)
  const str = FORMULA.test(text) ? `'${text}` : text
  if (/[",\r\n]/.test(str)) {
    return `"${str.replaceAll('"', '""')}"`
  }
  return str
}

export const buildCsv = (headers: readonly string[], rows: readonly (readonly unknown[])[]) => {
  const lines = [
    headers.map(escapeCell).join(","),
    ...rows.map((row) => row.map(escapeCell).join(","))
  ]
  return lines.join("\r\n")
}

export const downloadCsv = (csv: string, filename = "export.csv") => {
  if (typeof document === "undefined" || typeof URL === "undefined") return
  // Without the mark Excel does not recognize UTF-8 and garbles everything but English
  const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8;" })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = filename.endsWith(".csv") ? filename : `${filename}.csv`
  link.click()
  URL.revokeObjectURL(url)
}
