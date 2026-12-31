import { mount } from "@vue/test-utils"
import { describe, expect, it, vi } from "vitest"
import { defineComponent, h, ref } from "vue"
import {
  type DeepPartial,
  TactButton,
  TactProvider,
  type UiKitMessages,
  useUiKitConfig
} from "../src"
import { useAddonConfig } from "../src/composables/useAddonConfig"
import translations from "../src/editor/messages.json"
import { en, resolveUiKitLocale, ru, tr, uiKitLocales } from "../src/locales"

describe("TactProvider", () => {
  it("provides complete built-in translations for every supported locale", () => {
    expect(Object.keys(uiKitLocales)).toEqual([
      "da",
      "de",
      "en",
      "es",
      "fi",
      "fr",
      "lv",
      "no",
      "ru",
      "sv",
      "tr"
    ])
    for (const { messages } of Object.values(uiKitLocales)) {
      expect(Object.keys(messages.common).sort()).toEqual(Object.keys(en.messages.common).sort())
      expect(Object.keys(messages.avatar).sort()).toEqual(Object.keys(en.messages.avatar).sort())
      expect(Object.keys(messages.media).sort()).toEqual(Object.keys(en.messages.media).sort())
      expect(Object.keys(messages.dateRange).sort()).toEqual(
        Object.keys(en.messages.dateRange).sort()
      )
      expect(Object.keys(messages.toast).sort()).toEqual(Object.keys(en.messages.toast).sort())
      expect(Object.keys(messages.screenReader!)).toEqual(Object.keys(en.messages.screenReader!))
    }
    expect(resolveUiKitLocale("fr-FR").code).toBe("fr")
  })

  it("provides built-in English defaults without a provider", () => {
    const Probe = defineComponent({
      setup() {
        const config = useUiKitConfig()
        return { config }
      },
      template: "<div>{{ config.locale.value.code }}:{{ config.messages.value.common.close }}</div>"
    })

    const wrapper = mount(Probe)
    expect(wrapper.text()).toBe("en:Close")
  })

  it("switches built-in locales reactively", async () => {
    const activeCode = ref("en")

    const Consumer = defineComponent({
      setup() {
        const config = useUiKitConfig()
        return { config }
      },
      template:
        "<span>{{ config.messages.value.common.cancel }}|{{ config.messages.value.media.clickToUndo }}</span>"
    })

    const Host = defineComponent({
      components: { TactProvider, Consumer },
      setup() {
        return { activeCode, resolveUiKitLocale }
      },
      template: `
        <tact-provider :locale="resolveUiKitLocale(activeCode)">
          <consumer />
        </tact-provider>
      `
    })

    const wrapper = mount(Host)
    expect(wrapper.text()).toBe(`${en.messages.common.cancel}|${en.messages.media.clickToUndo}`)

    activeCode.value = "ru"
    await wrapper.vm.$nextTick()
    expect(wrapper.text()).toBe(`${ru.messages.common.cancel}|${ru.messages.media.clickToUndo}`)

    activeCode.value = "tr"
    await wrapper.vm.$nextTick()
    expect(wrapper.text()).toBe(`${tr.messages.common.cancel}|${tr.messages.media.clickToUndo}`)
  })

  it("deep-merges message overrides", () => {
    const Consumer = defineComponent({
      setup() {
        const config = useUiKitConfig()
        return { config }
      },
      template:
        "<span>{{ config.messages.value.common.close }}|{{ config.messages.value.common.cancel }}</span>"
    })

    const wrapper = mount(TactProvider, {
      props: {
        locale: en,
        messages: {
          common: {
            close: "Dismiss"
          }
        }
      },
      slots: {
        default: () => h(Consumer)
      }
    })

    expect(wrapper.text()).toBe("Dismiss|Cancel")
  })

  it("keeps the other sections when only some texts are overridden", () => {
    const Consumer = defineComponent({
      setup: () => useAddonConfig("editor", translations),
      template: "<span>{{ messages.editor?.modeRich }}|{{ messages.editor?.undo }}</span>"
    })
    const textWith = (messages: DeepPartial<UiKitMessages>) =>
      mount(TactProvider, {
        props: { locale: ru, messages },
        slots: { default: () => h(Consumer) }
      }).text()
    const { modeRich, undo } = translations.ru
    expect(textWith({ common: { close: "Убрать" } })).toBe(`${modeRich}|${undo}`)
    expect(textWith({ editor: { modeRich: "Текст" } })).toBe(`Текст|${undo}`)
  })

  it("uses injected linkComponent inside TactButton when `to` is provided", () => {
    const CustomLink = defineComponent({
      props: {
        to: {
          type: [String, Object],
          required: true
        }
      },
      template:
        '<a class="custom-link" :data-to="typeof to === \'string\' ? to : to.path"><slot /></a>'
    })

    const wrapper = mount(TactProvider, {
      props: {
        linkComponent: CustomLink
      },
      slots: {
        default: () => h(TactButton, { to: "/companies" }, { default: () => "Companies" })
      }
    })

    const link = wrapper.find("a.custom-link")
    expect(link.exists()).toBe(true)
    expect(link.attributes("data-to")).toBe("/companies")
    expect(link.text()).toBe("Companies")
  })

  it("keeps the app mounted when a theme appears or disappears", async () => {
    const onMounted = vi.fn()
    const Child = defineComponent({ mounted: onMounted, template: "<input />" })
    const wrapper = mount(TactProvider, { slots: { default: () => h(Child) } })
    const input = wrapper.get("input").element
    expect(wrapper.find("[data-ui-scope]").exists()).toBe(false)

    await wrapper.setProps({ accent: "#123456" })
    expect(wrapper.get("[data-ui-scope]").attributes("style")).toContain("--ui-primary")
    await wrapper.setProps({ accent: undefined })
    expect(wrapper.find("[data-ui-scope]").exists()).toBe(false)

    expect(wrapper.get("input").element).toBe(input)
    expect(onMounted).toHaveBeenCalledTimes(1)
  })

  it("inherits parent values for options passed as undefined", () => {
    const Probe = defineComponent({
      setup: () => ({ theme: useUiKitConfig().theme }),
      template: "<i>{{ theme.typography.scale }}|{{ theme.typography.headingWeight }}</i>"
    })
    const wrapper = mount(TactProvider, {
      props: { typography: { scale: 1.2, headingWeight: 600 } },
      slots: {
        default: () =>
          h(
            TactProvider,
            { typography: { scale: undefined, headingWeight: 800 } },
            { default: () => h(Probe) }
          )
      }
    })
    expect(wrapper.get("i").text()).toBe("1.2|800")
  })

  describe("inside of another theme", () => {
    /** The tokens of the inner provider */
    const innerTokens = (outer: Record<string, unknown>, inner: Record<string, unknown>) => {
      const wrapper = mount(TactProvider, {
        props: outer,
        slots: { default: () => h(TactProvider, inner, { default: () => h("i") }) }
      })
      const { style } = wrapper.get("i").element.parentElement!
      return (name: string) => style.getPropertyValue(name)
    }

    it("keeps the tokens from outside", () => {
      const tokens = { "--ui-surface": "#fffdf5", "--ui-card-padding": "20px", "--brand": "1" }
      const token = innerTokens({ preset: "minimal", tokens }, { density: "compact" })
      expect(token("--ui-surface")).toBe("#fffdf5")
      expect(token("--brand")).toBe("1")
      // The density sets this one itself
      expect(token("--ui-card-padding")).not.toBe("20px")

      const own = innerTokens({ tokens }, { radius: "none", tokens: { "--ui-surface": "#eeeeee" } })
      expect(own("--ui-surface")).toBe("#eeeeee")
      expect(own("--brand")).toBe("1")
      expect(innerTokens({ tokens }, { preset: "studio" })("--brand")).toBe("")
    })

    it("uses its own colors in the dark scheme as well", () => {
      const outer = { darkColors: { primary: "#e89a7f", success: "#4ade80", danger: "#fca5a5" } }
      const token = innerTokens(outer, { accent: "#0f766e", colors: { success: "#166534" } })
      expect(token("--ui-primary")).not.toContain("#e89a7f")
      expect(token("--ui-success")).not.toContain("#4ade80")
      expect(token("--ui-danger")).toContain("#fca5a5")
    })
  })
})
