let registrationPromise: Promise<boolean> | null = null

export const isWebGlAvailable = (): boolean => {
  if (typeof document === "undefined") return false
  try {
    const canvas = document.createElement("canvas")
    return Boolean(
      canvas.getContext("webgl2") ||
      canvas.getContext("webgl") ||
      canvas.getContext("experimental-webgl")
    )
  } catch {
    return false
  }
}

export const registerModelViewer = (
  loader: () => Promise<unknown> = () => import("@google/model-viewer")
): Promise<boolean> => {
  if (typeof window === "undefined" || typeof customElements === "undefined") {
    return Promise.resolve(false)
  }
  if (customElements.get("model-viewer")) {
    return Promise.resolve(true)
  }
  if (!registrationPromise) {
    registrationPromise = loader()
      .then(() => Boolean(customElements.get("model-viewer")))
      .catch(() => {
        registrationPromise = null
        return false
      })
  }
  return registrationPromise
}

export const resetModelViewerRegistrationForTests = () => {
  registrationPromise = null
}
