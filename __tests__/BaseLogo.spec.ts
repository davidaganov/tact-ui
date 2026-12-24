import { mount } from "@vue/test-utils"
import { describe, expect, it } from "vitest"
import { BaseLogo } from "../src"

describe("BaseLogo", () => {
  it("creates a working native link without a router provider", () => {
    const wrapper = mount(BaseLogo, {
      props: { src: "/logo.png", alt: "Brand", to: "/home" }
    })
    expect(wrapper.attributes("href")).toBe("/home")
    expect(wrapper.attributes("to")).toBeUndefined()
  })
})
