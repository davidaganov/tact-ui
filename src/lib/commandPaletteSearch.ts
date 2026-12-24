const escapeRegExp = (value: string): string => {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

export const tokenizeSearchQuery = (query: string): string[] => {
  return query.trim().toLowerCase().split(/\s+/).filter(Boolean)
}

export const getHighlightedTextParts = (
  text: string,
  query: string
): Array<{ text: string; highlight: boolean }> => {
  const tokens = [...new Set(tokenizeSearchQuery(query))]
  if (!text || tokens.length === 0) return [{ text, highlight: false }]

  const pattern = tokens
    .slice()
    .sort((a, b) => b.length - a.length)
    .map(escapeRegExp)
    .join("|")
  const regex = new RegExp(`(${pattern})`, "gi")
  const tokenSet = new Set(tokens)

  return text
    .split(regex)
    .filter(Boolean)
    .map((part) => ({
      text: part,
      highlight: tokenSet.has(part.toLowerCase())
    }))
}
