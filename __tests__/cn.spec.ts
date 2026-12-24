import { describe, expect, it } from "vitest"
import { cn } from "../src/lib/cn"

describe("cn", () => {
  it("merges conflicting Tailwind classes", () => {
    expect(cn("px-2 py-1", "px-4")).toBe("py-1 px-4")
  })

  it("preserves custom typography font-size alongside text colors", () => {
    expect(cn("text-body-sm", "text-fg-500")).toBe("text-body-sm text-fg-500")
    expect(cn("text-h3", "text-primary-500")).toBe("text-h3 text-primary-500")
  })

  it("merges conflicting custom typography font-size classes", () => {
    expect(cn("text-body-sm", "text-body-lg")).toBe("text-body-lg")
    expect(cn("text-label-sm", "text-label-md")).toBe("text-label-md")
  })
})
