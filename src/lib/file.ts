export const isImageFile = (name: string, mimeType?: string): boolean => {
  if (mimeType?.startsWith("image/")) return true
  return /\.(jpe?g|png|webp|gif|avif)$/i.test(name)
}

export const downloadFileFromUrl = async (url: string, filename = "file"): Promise<void> => {
  if (!url) return

  const triggerDownload = (href: string) => {
    const anchor = document.createElement("a")
    anchor.href = href
    anchor.download = filename || "file"
    anchor.click()
  }

  try {
    if (url.startsWith("blob:") || url.startsWith("data:")) {
      triggerDownload(url)
      return
    }

    const response = await fetch(url)
    if (!response.ok) throw new Error(`Download failed (${response.status})`)

    const blob = await response.blob()
    const objectUrl = URL.createObjectURL(blob)
    triggerDownload(objectUrl)
    URL.revokeObjectURL(objectUrl)
  } catch {
    window.open(url, "_blank", "noopener,noreferrer")
  }
}
