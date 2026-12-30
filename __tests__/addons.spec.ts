import { flushPromises, mount } from "@vue/test-utils"
import { describe, expect, it, vi } from "vitest"
import { z } from "zod"
import { createSSRApp, h } from "vue"
import { renderToString } from "vue/server-renderer"
import {
  TactAreaChart,
  TactFunnelChart,
  TactGaugeChart,
  TactHeatmapChart,
  TactRadarChart,
  TactSparkline
} from "../src/charts"
import { TactCodeBlock, TactCodeDiff, TactTerminalBlock } from "../src/code"
import { type SchedulerEvent, TactScheduler } from "../src/dates-adv"
import { TactRichEditor } from "../src/editor"
import {
  TactAutoForm,
  TactFieldArray,
  TactFormWizard,
  TactSchemaForm,
  toZodTypedSchema
} from "../src/forms"
import { type KanbanColumn, TactKanbanBoard } from "../src/kanban"
import { TactMap } from "../src/maps"
import {
  type MarkdownHeading,
  TactMarkdown,
  TactMarkdownNavigation,
  TactStreamingMarkdown
} from "../src/markdown"
import { markdownMath } from "../src/markdown/math"
import {
  readMotionDuration,
  TactMotionCard,
  TactMotionCounter,
  TactMotionDrawerStack,
  TactMotionExpandCard,
  TactMotionMarquee,
  TactMotionPresence,
  TactMotionReorder,
  TactMotionScrollProgress,
  TactMotionScrollReveal,
  TactMotionTabs,
  TactMotionTextReveal,
  TactStaggerList
} from "../src/motion"
import { TactDataGrid } from "../src/table"
import { buildCsv } from "../src/table/csvExport"

describe("optional addons", () => {
  it("renders TactCodeBlock fallback and tabs cleanly", async () => {
    const wrapper = mount(TactCodeBlock, {
      props: {
        tabs: [
          { label: "app.vue", code: "<TactButton />", lang: "vue" },
          { label: "main.ts", code: "createApp(App)", lang: "ts" }
        ]
      }
    })
    expect(wrapper.text()).toContain("app.vue")
    expect(wrapper.text()).toContain("<TactButton />")
    const buttons = wrapper.findAll("button")
    await buttons.find((b) => b.text() === "main.ts")!.trigger("click")
    expect(wrapper.text()).toContain("createApp(App)")
    wrapper.unmount()

    const html = await renderToString(
      createSSRApp({ render: () => h(TactCodeBlock, { code: "const x = 1", lang: "ts" }) })
    )
    expect(html).toContain("const x = 1")
  })

  it("mounts TactRichEditor with formatting toolbar", async () => {
    const wrapper = mount(TactRichEditor, {
      props: { modelValue: "<p>Hello TactUI</p>" }
    })
    await wrapper.vm.$nextTick()
    expect(wrapper.find('[role="toolbar"]').exists()).toBe(true)
    expect(wrapper.find('[aria-label="Bold"]').exists()).toBe(true)
    wrapper.unmount()
  })

  it("renders TactDataGrid with sorting, search, and pagination", async () => {
    const rows = [
      { name: "Charlie", role: "QA" },
      { name: "Alice", role: "Design" },
      { name: "Bob", role: "Frontend" }
    ]
    const wrapper = mount(TactDataGrid, {
      props: {
        data: rows,
        columns: [
          { accessorKey: "name", header: "Name" },
          { accessorKey: "role", header: "Role" }
        ],
        pageSize: 2
      }
    })
    expect(wrapper.findAll("tbody tr")).toHaveLength(2)
    await wrapper.find("input").setValue("Alice")
    expect(wrapper.findAll("tbody tr")).toHaveLength(1)
    expect(wrapper.text()).toContain("Alice")
    wrapper.unmount()
  })

  it("validates Zod schemas and maps server errors in TactSchemaForm", async () => {
    const schema = z.object({
      name: z.string().min(2, "Too short"),
      email: z.string().email("Invalid email")
    })

    const typed = toZodTypedSchema(schema)
    const bad = await typed.parse({ name: "A", email: "nope" })
    expect(bad.errors).toHaveLength(2)

    const wrapper = mount(TactSchemaForm, {
      props: {
        schema,
        initialValues: { name: "A", email: "invalid" }
      },
      slots: {
        default: ({ values, errors, setFieldValue }: Record<string, unknown>) => {
          const vals = values as Record<string, string>
          const errs = errors as Record<string, string | undefined>
          const update = setFieldValue as (name: string, value: unknown) => void
          return h("div", [
            h("input", {
              name: "name",
              value: vals.name,
              "aria-invalid": Boolean(errs.name),
              onInput: (e: Event) => update("name", (e.target as HTMLInputElement).value)
            }),
            h("input", {
              name: "email",
              value: vals.email,
              "aria-invalid": Boolean(errs.email),
              onInput: (e: Event) => update("email", (e.target as HTMLInputElement).value)
            }),
            errs.name ? h("span", { class: "err-name" }, errs.name) : null,
            errs.email ? h("span", { class: "err-email" }, errs.email) : null,
            h("button", { type: "submit" }, "Submit")
          ])
        }
      }
    })

    await wrapper.find("form").trigger("submit")
    await vi.waitFor(() => {
      expect(wrapper.emitted("invalid")).toBeTruthy()
    })
    expect(wrapper.find(".err-name").text()).toBe("Too short")
    expect(wrapper.find(".err-email").text()).toBe("Invalid email")

    await wrapper.find('input[name="name"]').setValue("TactUI")
    await wrapper.find('input[name="email"]').setValue("team@tact-ui.dev")
    await wrapper.find("form").trigger("submit")
    await vi.waitFor(() => {
      expect(wrapper.emitted("submit")).toBeTruthy()
    })
    expect(wrapper.emitted("submit")?.[0]?.[0]).toEqual({
      name: "TactUI",
      email: "team@tact-ui.dev"
    })

    await wrapper.setProps({ serverErrors: { email: "Already taken" } })
    await flushPromises()
    expect(wrapper.find(".err-email").text()).toBe("Already taken")
    wrapper.unmount()

    const html = await renderToString(
      createSSRApp({
        render: () =>
          h(
            TactSchemaForm,
            { schema, initialValues: { name: "TactUI", email: "a@b.co" } },
            { default: () => h("button", { type: "submit" }, "Save") }
          )
      })
    )
    expect(html).toContain("Save")
  })

  it("renders TactKanbanBoard and moves cards via keyboard and controls", async () => {
    const columns: KanbanColumn[] = [
      {
        id: "todo",
        title: "To Do",
        cards: [
          { id: "c1", title: "Ship tokens", priority: "high", tags: ["Core"] },
          { id: "c2", title: "Update docs", priority: "low" }
        ]
      },
      {
        id: "done",
        title: "Done",
        wipLimit: 2,
        cards: []
      }
    ]

    const wrapper = mount(TactKanbanBoard, {
      props: { modelValue: columns }
    })

    expect(wrapper.text()).toContain("To Do")
    expect(wrapper.text()).toContain("Ship tokens")

    await wrapper.find('[aria-label="Move Ship tokens to next column"]').trigger("click")
    const moveEvents = wrapper.emitted("move")
    expect(moveEvents).toBeTruthy()
    expect(moveEvents?.[0]?.[0]).toMatchObject({
      fromColumnId: "todo",
      toColumnId: "done"
    })

    const updated = wrapper.emitted("update:modelValue")?.at(-1)?.[0] as KanbanColumn[]
    expect(updated[0]?.cards.map((c) => c.id)).toEqual(["c2"])
    expect(updated[1]?.cards.map((c) => c.id)).toEqual(["c1"])

    await wrapper.find('[aria-label="Add card to Done"]').trigger("click")
    await wrapper.find('input[placeholder="Card title"]').setValue("Write release notes")
    await wrapper.find("form").trigger("submit")
    const afterAdd = wrapper.emitted("update:modelValue")?.at(-1)?.[0] as KanbanColumn[]
    expect(afterAdd[1]?.cards.some((c) => c.title === "Write release notes")).toBe(true)
    expect(wrapper.emitted("add-card")).toBeTruthy()
    wrapper.unmount()

    const html = await renderToString(
      createSSRApp({ render: () => h(TactKanbanBoard, { modelValue: columns }) })
    )
    expect(html).toContain("Ship tokens")
  })

  it("renders TactMap cleanly with fallback markers and scheme syncing", async () => {
    const markers = [
      { id: "m1", lng: 13.405, lat: 52.52, title: "Berlin HQ", description: "Main studio" }
    ]
    const wrapper = mount(TactMap, {
      props: {
        center: [13.405, 52.52],
        zoom: 12,
        scheme: "dark",
        markers
      }
    })
    await wrapper.vm.$nextTick()
    expect(wrapper.find("[data-scheme='dark']").exists()).toBe(true)
    expect(wrapper.find("[data-map-fallback]").exists()).toBe(true)
    expect(wrapper.text()).toContain("Berlin HQ")

    await wrapper
      .findAll("button")
      .find((b) => b.text().includes("Berlin HQ"))!
      .trigger("click")
    expect(wrapper.emitted("marker-click")?.[0]?.[0]).toMatchObject({ id: "m1" })
    expect(wrapper.text()).toContain("Main studio")
    wrapper.unmount()

    const html = await renderToString(createSSRApp({ render: () => h(TactMap, { markers }) }))
    expect(html).toContain("Interactive map")
  })

  it("renders TactMotionPresence and TactStaggerList with TactUI durations", async () => {
    expect(readMotionDuration("fast")).toBeGreaterThan(0)
    expect(readMotionDuration(0.3)).toBe(0.3)
    document.documentElement.style.setProperty("--ui-dur", "0ms")
    expect(readMotionDuration("normal")).toBe(0)
    document.documentElement.style.removeProperty("--ui-dur")

    const presence = mount(TactMotionPresence, {
      props: { show: true, preset: "scale", duration: 0 },
      slots: { default: () => h("p", "Animated card") }
    })
    expect(presence.text()).toContain("Animated card")
    await presence.setProps({ show: false })
    await flushPromises()
    presence.unmount()

    const stagger = mount(TactStaggerList, {
      props: {
        duration: 0,
        stagger: 0,
        items: [
          { id: "1", label: "First" },
          { id: "2", label: "Second" }
        ]
      },
      slots: {
        default: ({ item }: { item: Record<string, unknown> }) =>
          h("span", String(item.label ?? ""))
      }
    })
    expect(stagger.text()).toContain("First")
    expect(stagger.text()).toContain("Second")
    await flushPromises()
    stagger.unmount()

    const html = await renderToString(
      createSSRApp({
        render: () =>
          h(TactMotionPresence, { show: true }, { default: () => h("span", "SSR motion") })
      })
    )
    expect(html).toContain("SSR motion")
  })

  it("renders extended Motion suite components cleanly", async () => {
    const origAnimate = Element.prototype.animate
    Object.defineProperty(Element.prototype, "animate", {
      value: undefined,
      configurable: true,
      writable: true
    })

    try {
      const tabs = mount(TactMotionTabs, {
        props: {
          items: [
            { value: "a", label: "Tab A", description: "Alpha panel" },
            { value: "b", label: "Tab B", description: "Beta panel" }
          ]
        }
      })
      expect(tabs.text()).toContain("Alpha panel")
      const [first, second] = tabs.findAll('[role="tab"]')
      expect([first, second].map((tab) => tab!.attributes("tabindex"))).toEqual(["0", "-1"])
      expect(tabs.get('[role="tabpanel"]').attributes("aria-labelledby")).toBe(
        first!.attributes("id")
      )
      await first!.trigger("keydown", { key: "ArrowLeft" })
      expect(tabs.emitted("update:modelValue")).toEqual([["b"]])
      await tabs.findAll('[role="tab"]')[1]!.trigger("click")
      await flushPromises()
      expect(tabs.emitted("update:modelValue")?.[0]).toEqual(["b"])
      tabs.unmount()

      const expand = mount(TactMotionExpandCard, {
        props: { title: "Expandable", details: "Hidden details", highlights: ["Spring"] }
      })
      expect(expand.text()).not.toContain("Hidden details")
      await expand.find("button").trigger("click")
      expect(expand.text()).toContain("Hidden details")
      expand.unmount()

      const card = mount(TactMotionCard, {
        slots: { default: () => h("p", "Tilted card") }
      })
      expect(card.text()).toContain("Tilted card")
      card.unmount()

      const counter = mount(TactMotionCounter, {
        props: { value: 420, prefix: "$", duration: 0, label: "Revenue" }
      })
      expect(counter.text()).toContain("$420")
      counter.unmount()

      const reveal = mount(TactMotionScrollReveal, {
        props: { duration: 0 },
        slots: { default: () => h("p", "Revealed") }
      })
      expect(reveal.text()).toContain("Revealed")
      reveal.unmount()

      const reorder = mount(TactMotionReorder, {
        props: {
          modelValue: [
            { id: "1", label: "Item one", meta: "A" },
            { id: "2", label: "Item two", meta: "B" }
          ]
        }
      })
      expect(reorder.text()).toContain("Item one")
      expect(reorder.text()).toContain("Item two")
      await reorder.get('button[aria-label="Move Item one"]').trigger("keydown", { key: "ArrowUp" })
      expect(reorder.emitted("update:modelValue")).toBeUndefined()
      await reorder
        .get('button[aria-label="Move Item one"]')
        .trigger("keydown", { key: "ArrowDown" })
      expect(reorder.emitted("update:modelValue")![0]![0]).toMatchObject([{ id: "2" }, { id: "1" }])
      expect(reorder.get('[role="status"]').text()).toBe("Item one: 2 / 2")
      reorder.unmount()

      const marquee = mount(TactMotionMarquee, {
        props: {
          items: [
            { id: "v", label: "Vue 3", meta: "Core" },
            { id: "r", label: "Reka UI" }
          ]
        }
      })
      expect(marquee.text()).toContain("Vue 3")
      marquee.unmount()

      const links = mount(TactMotionMarquee, {
        slots: { default: () => h("a", { href: "/a" }, "A") }
      })
      expect(links.findAll("a").map((link) => link.attributes("tabindex"))).toEqual([
        undefined,
        "-1"
      ])
      links.unmount()

      const textReveal = mount(TactMotionTextReveal, {
        props: { text: "Tactile motion", by: "word", preset: "blur", duration: 0, stagger: 0 }
      })
      expect(textReveal.get(".sr-only").text()).toBe("Tactile motion")
      textReveal.unmount()

      const progress = mount(TactMotionScrollProgress, {
        props: { position: "inline", showPercent: true }
      })
      expect(progress.find('[role="progressbar"]').exists()).toBe(true)
      progress.unmount()

      const stack = mount(TactMotionDrawerStack, {
        props: {
          modelValue: [
            { id: "s1", title: "Deploy ready", subtitle: "Checks passed" },
            { id: "s2", title: "Review PR", subtitle: "Two comments" }
          ]
        }
      })
      expect(stack.text()).toContain("Deploy ready")
      await stack.find('button[aria-label="Dismiss Deploy ready"]').trigger("click")
      expect(stack.emitted("dismiss")).toBeTruthy()
      stack.unmount()
    } finally {
      Object.defineProperty(Element.prototype, "animate", {
        value: origAnimate,
        configurable: true,
        writable: true
      })
    }

    const ssrStack = await renderToString(
      createSSRApp({
        render: () => h(TactMotionScrollProgress, { position: "inline" })
      })
    )
    expect(ssrStack).toContain("progressbar")
  })

  it("renders expanded charts suite with loading, empty, and export controls", async () => {
    const areaLoading = mount(TactAreaChart, {
      props: {
        labels: ["A", "B"],
        series: [{ key: "s", label: "S", data: [1, 2] }],
        loading: true
      }
    })
    expect(areaLoading.find('[aria-busy="true"]').exists()).toBe(true)
    expect(areaLoading.find('[data-chart-skeleton="area"]').exists()).toBe(true)
    areaLoading.unmount()

    const funnelLoading = mount(TactFunnelChart, {
      props: { data: [], loading: true }
    })
    expect(funnelLoading.find('[data-chart-skeleton="funnel"]').exists()).toBe(true)
    funnelLoading.unmount()

    const areaEmpty = mount(TactAreaChart, {
      props: {
        labels: [],
        series: [],
        empty: true,
        emptyText: "Nothing here"
      }
    })
    expect(areaEmpty.text()).toContain("Nothing here")
    areaEmpty.unmount()

    const areaExport = mount(TactAreaChart, {
      props: {
        labels: ["A", "B"],
        series: [{ key: "s", label: "S", data: [10, 20] }],
        exportable: true
      }
    })
    expect(areaExport.find('[aria-label="Export PNG"]').exists()).toBe(true)
    expect(areaExport.find('[aria-label="Export SVG"]').exists()).toBe(true)
    areaExport.unmount()

    const spark = mount(TactSparkline, { props: { data: [1, 4, 3, 7] } })
    expect(spark.find('[role="img"]').exists()).toBe(true)
    spark.unmount()

    const heatmap = mount(TactHeatmapChart, {
      props: {
        data: [
          ["2026-01-01", 4],
          ["2026-01-02", 8]
        ],
        range: ["2026-01-01", "2026-01-31"]
      }
    })
    expect(heatmap.find('[role="img"]').exists()).toBe(true)
    heatmap.unmount()

    const gauge = mount(TactGaugeChart, { props: { value: 92, label: "SLA" } })
    expect(gauge.find('[role="img"]').exists()).toBe(true)
    gauge.unmount()

    const radar = mount(TactRadarChart, {
      props: {
        indicators: [
          { name: "Speed", max: 100 },
          { name: "DX", max: 100 }
        ],
        series: [{ name: "TactUI", values: [95, 92] }]
      }
    })
    expect(radar.find('[role="img"]').exists()).toBe(true)
    radar.unmount()

    const funnel = mount(TactFunnelChart, {
      props: {
        data: [
          { name: "Visits", value: 100 },
          { name: "Paid", value: 30 }
        ]
      }
    })
    expect(funnel.find('[role="img"]').exists()).toBe(true)
    funnel.unmount()
  })

  it("renders TactCodeDiff, TactTerminalBlock, and collapsible TactCodeBlock", async () => {
    const code = mount(TactCodeBlock, {
      props: {
        code: "line 1\nline 2\nline 3",
        showLineNumbers: true,
        highlightLines: [2],
        collapsible: true
      }
    })
    expect(code.text()).toContain("Expand")
    await code
      .findAll("button")
      .find((b) => b.text().includes("Expand"))!
      .trigger("click")
    expect(code.text()).toContain("Collapse")
    code.unmount()

    const diff = mount(TactCodeDiff, {
      props: {
        filename: "index.ts",
        before: "const a = 1\nconst b = 2",
        after: "const a = 1\nconst b = 3\nconst c = 4"
      }
    })
    expect(diff.text()).toContain("+2")
    expect(diff.text()).toContain("-1")
    await diff.setProps({ mode: "unified" })
    expect(diff.text()).toContain("const c = 4")
    diff.unmount()

    const term = mount(TactTerminalBlock, { props: { packageName: "tact-ui" } })
    expect(term.text()).toContain("pnpm add tact-ui")
    await term
      .findAll("button")
      .find((b) => b.text().trim() === "npm")!
      .trigger("click")
    expect(term.text()).toContain("npm install tact-ui")
    term.unmount()
  })

  it("supports Markdown mode and a word counter in TactRichEditor", async () => {
    const wrapper = mount(TactRichEditor, {
      props: { modelValue: "<p>Hello TactUI editor</p>" }
    })
    await wrapper.vm.$nextTick()
    expect(wrapper.text()).toContain("3 words")
    const mdTab = wrapper.findAll('[role="tab"]').find((el) => el.text().includes("Markdown"))
    expect(mdTab).toBeTruthy()
    await mdTab!.trigger("click")
    expect(wrapper.find("textarea").exists()).toBe(true)
    wrapper.unmount()
  })

  it("supports selection, expansion, virtualization, and CSV export in TactDataGrid", async () => {
    const csv = buildCsv(["Name"], [['Maya, "Lead"']])
    expect(csv).toContain('"Maya, ""Lead"""')

    const cells = ['=HYPERLINK("x")', "@SUM(1)", "-2+cmd|x", "+cmd", -5, "+371 (20) 00-00", "a=b"]
    expect(
      buildCsv(
        ["Text"],
        cells.map((cell) => [cell])
      )
        .split("\r\n")
        .slice(1)
    ).toEqual([
      `"'=HYPERLINK(""x"")"`,
      "'@SUM(1)",
      "'-2+cmd|x",
      "'+cmd",
      "-5",
      "+371 (20) 00-00",
      "a=b"
    ])

    const rows = Array.from({ length: 200 }, (_, i) => ({
      name: `User ${i}`,
      role: i % 2 === 0 ? "Engineer" : "Designer"
    }))

    const wrapper = mount(TactDataGrid, {
      props: {
        data: rows,
        columns: [
          { accessorKey: "name", header: "Name" },
          { accessorKey: "role", header: "Role" }
        ],
        selectable: true,
        expandable: true,
        exportable: true,
        virtual: true,
        virtualHeight: "200px",
        rowHeight: 40
      },
      slots: {
        expanded: ({ row }: { row: Record<string, unknown> }) => h("span", `Extra ${row.name}`)
      }
    })

    expect(wrapper.findAll("tbody tr").length).toBeLessThan(30)
    await wrapper.find('[aria-label="Select row 1"]').trigger("click")
    expect(wrapper.text()).toContain("1 selected")
    await wrapper.find('[aria-label="Toggle row details"]').trigger("click")
    expect(wrapper.text()).toContain("Extra User 0")
    wrapper.unmount()
  })

  it("validates TactFormWizard, TactFieldArray, and TactAutoForm", async () => {
    const step1Schema = z.object({ workspace: z.string().min(2, "Too short") })
    const step2Schema = z.object({ plan: z.string().min(2, "Select plan") })
    const wizard = mount(TactFormWizard, {
      props: {
        steps: [
          { id: "s1", title: "Step 1", schema: step1Schema },
          { id: "s2", title: "Step 2", schema: step2Schema },
          { id: "s3", title: "Step 3" }
        ],
        initialValues: { workspace: "A", plan: "" }
      },
      slots: {
        step: ({
          step,
          values,
          errors,
          setFieldValue
        }: {
          step: { id: string }
          values: Record<string, unknown>
          errors: Record<string, string | undefined>
          setFieldValue: (k: string, v: unknown) => void
        }) => {
          if (step.id === "s1") {
            return h("div", [
              h("input", {
                name: "workspace",
                value: String(values.workspace ?? ""),
                onInput: (e: Event) =>
                  setFieldValue("workspace", (e.target as HTMLInputElement).value)
              }),
              errors.workspace ? h("span", { class: "wiz-err" }, errors.workspace) : null
            ])
          }
          if (step.id === "s2") {
            return h("div", [
              h("input", {
                name: "plan",
                value: String(values.plan ?? ""),
                onInput: (e: Event) => setFieldValue("plan", (e.target as HTMLInputElement).value)
              }),
              errors.plan ? h("span", { class: "wiz-err" }, errors.plan) : null
            ])
          }
          return h("div", { class: "wiz-review" }, `${values.workspace}:${values.plan}`)
        }
      }
    })

    await wizard.find("form").trigger("submit")
    await flushPromises()
    expect(wizard.find(".wiz-err").text()).toBe("Too short")
    await wizard.find('input[name="workspace"]').setValue("Studio")
    await wizard.find("form").trigger("submit")
    await flushPromises()
    expect(wizard.emitted("step-change")?.[0]).toEqual([1])

    // Fill step 2, go back to step 1, jump back to step 2 via stepper header
    await wizard.find('input[name="plan"]').setValue("enterprise")
    await wizard
      .findAll("button")
      .find((b) => b.text().includes("Back"))!
      .trigger("click")
    await flushPromises()
    expect((wizard.find('input[name="workspace"]').element as HTMLInputElement).value).toBe(
      "Studio"
    )

    const step2HeaderBtn = wizard.findAll("button").find((b) => b.text().includes("Step 2"))!
    expect(step2HeaderBtn.attributes("disabled")).toBeUndefined()
    await step2HeaderBtn.trigger("mousedown", { button: 0 })
    await flushPromises()
    expect((wizard.find('input[name="plan"]').element as HTMLInputElement).value).toBe("enterprise")

    // Advance to step 3, then back to step 2 -> step 2 values still preserved
    await wizard.find("form").trigger("submit")
    await flushPromises()
    expect(wizard.find(".wiz-review").text()).toBe("Studio:enterprise")
    await wizard
      .findAll("button")
      .find((b) => b.text().includes("Back"))!
      .trigger("click")
    await flushPromises()
    expect((wizard.find('input[name="plan"]').element as HTMLInputElement).value).toBe("enterprise")

    // Submit on step 3
    await wizard.find("form").trigger("submit")
    await flushPromises()
    await wizard.find("form").trigger("submit")
    await flushPromises()
    expect(wizard.emitted("submit")?.[0]?.[0]).toMatchObject({
      workspace: "Studio",
      plan: "enterprise"
    })
    wizard.unmount()

    const array = mount(TactFieldArray, {
      props: {
        label: "Items",
        modelValue: [{ title: "Alpha" }],
        defaultItem: () => ({ title: "Beta" })
      }
    })
    await array
      .findAll("button")
      .find((b) => b.text().includes("Add"))!
      .trigger("click")
    expect((array.emitted("update:modelValue")?.at(-1)?.[0] as unknown[]).length).toBe(2)
    array.unmount()

    const autoSchema = z.object({
      title: z.string().min(2, "Required"),
      active: z.boolean().optional()
    })
    const autoForm = mount(TactAutoForm, {
      props: { schema: autoSchema, initialValues: { title: "Demo", active: true } }
    })
    expect(autoForm.text()).toContain("Title")
    expect(autoForm.text()).toContain("Active")
    autoForm.unmount()
  })

  it("supports filters, column collapse, and swimlanes in TactKanbanBoard", async () => {
    const columns: KanbanColumn[] = [
      {
        id: "todo",
        title: "To Do",
        cards: [
          { id: "c1", title: "Ship tokens", priority: "high", tags: ["Core"], assignee: "Maya" },
          { id: "c2", title: "Update docs", priority: "low", tags: ["Docs"], assignee: "Leo" }
        ]
      }
    ]
    const wrapper = mount(TactKanbanBoard, {
      props: { modelValue: columns, showToolbar: true }
    })
    await wrapper.find('input[placeholder="Filter cards..."]').setValue("tokens")
    expect(wrapper.text()).toContain("Ship tokens")
    expect(wrapper.text()).not.toContain("Update docs")
    await wrapper.find('input[placeholder="Filter cards..."]').setValue("")
    await wrapper.find('[aria-label="Collapse To Do"]').trigger("click")
    expect(wrapper.find('[aria-label="Expand To Do"]').exists()).toBe(true)
    wrapper.unmount()
  })

  it("renders TactScheduler across week, day, month, timeline, and agenda views", async () => {
    const events: SchedulerEvent[] = [
      {
        id: "e1",
        title: "Design review",
        date: "2026-12-28",
        startHour: 10,
        durationHours: 2,
        color: "primary",
        location: "Studio A",
        resourceId: "studio-a"
      }
    ]

    const wrapper = mount(TactScheduler, {
      props: {
        date: "2026-12-28",
        view: "week",
        startHour: 9,
        endHour: 14,
        showNowIndicator: true,
        currentTimeHour: 10.5,
        resources: [{ id: "studio-a", name: "Studio A", role: "12 seats" }],
        events
      }
    })

    expect(wrapper.text()).toContain("Design review")
    expect(wrapper.find('[data-resize-handle="e1"]').exists()).toBe(true)
    await wrapper.find('[data-scheduler-event="e1"]').trigger("click")
    expect(wrapper.emitted("event-click")?.[0]?.[0]).toMatchObject({ id: "e1" })

    await wrapper
      .find('[data-scheduler-event="e1"]')
      .trigger("keydown", { key: "ArrowDown", altKey: true })
    expect(wrapper.emitted("event-move")?.[0]?.[0]).toMatchObject({
      date: "2026-12-28",
      startHour: 11
    })

    await wrapper.setProps({ view: "month" })
    expect(wrapper.find("[data-scheduler-month]").exists()).toBe(true)
    expect(wrapper.text()).toContain("Design review")

    await wrapper.setProps({ view: "timeline" })
    expect(wrapper.find("[data-scheduler-timeline]").exists()).toBe(true)
    expect(wrapper.text()).toContain("Studio A")

    await wrapper.setProps({ view: "agenda" })
    expect(wrapper.text()).toContain("Studio A")

    await wrapper.setProps({ view: "day" })
    expect(wrapper.text()).toContain("Design review")
    wrapper.unmount()

    const html = await renderToString(
      createSSRApp({
        render: () => h(TactScheduler, { date: "2026-12-28", view: "week", events })
      })
    )
    expect(html).toContain("Design review")
  })
})

describe("Markdown", () => {
  const source = [
    "# Привет",
    "# Привет",
    "- [x] done",
    "> [!NOTE]\n> message",
    "a | b\n---|---\nx | y",
    "~~old~~ [page][url] [^1]",
    "[url]: https://example.org",
    "[^1]: footnote",
    "~~~ts\nconst a = 1\n~~~"
  ].join("\n\n")
  it("renders safe nodes and unique anchors on the server", async () => {
    const html = await renderToString(
      createSSRApp({
        render: () =>
          h(TactMarkdown, {
            source:
              source +
              "\n\n<img onerror=alert(1)> [x](javascript:alert(1)) ![x](data:text/html,test)",
            headingPrefix: "article-"
          })
      })
    )
    for (const part of [
      'id="article-привет-2"',
      "<table",
      "<input",
      "checked",
      "NOTE",
      "<s>",
      "footnote",
      'href="https://example.org"',
      "<pre"
    ])
      expect(html).toContain(part)
    expect(html).not.toMatch(/<img|href="javascript:/)
  })
  it("renders a separate outline from the emitted headings", async () => {
    const article = mount(TactMarkdown, {
      props: { source: "## Title\n\n### Child", headingPrefix: "doc-" }
    })
    const headings = article.emitted("headings")![0]![0] as MarkdownHeading[]
    const nav = mount(TactMarkdownNavigation, { props: { headings, depth: 2 } })
    expect(nav.findAll("a")).toHaveLength(1)
    expect(nav.get("a").attributes("href")).toBe("#doc-title")
    await nav.setProps({ depth: 3 })
    expect(nav.findAll("a")).toHaveLength(2)
    nav.unmount()
    article.unmount()
  })
  it("plays formatted Markdown, pauses and exposes raw steps on demand", async () => {
    const stream = mount(TactStreamingMarkdown, {
      props: { source: "- [x] **Hello** world", finished: true, replaySpeed: 1 }
    })
    stream.vm.replay()
    stream.vm.pause()
    await stream.vm.$nextTick()
    expect(stream.get("input").element.checked).toBe(true)
    expect(stream.get("strong").text()).toBe("H")
    expect(stream.text()).toBe("H")
    stream.vm.resume()
    stream.vm.finish()
    await stream.vm.$nextTick()
    expect(stream.text()).toBe("Hello world")
    expect(stream.emitted("replayEnd")).toHaveLength(1)
    await stream.setProps({ replayStep: "word" })
    stream.vm.replay()
    await stream.vm.$nextTick()
    expect(stream.get("strong").text()).toBe("Hello")
    await stream.setProps({ replayMode: "raw", replayStep: "character", source: "[Hello](./)" })
    stream.vm.replay()
    await stream.vm.$nextTick()
    expect(stream.text()).toBe("[")
    stream.unmount()
  })
  it("reconciles every prefix and resolves late references", async () => {
    const props = { source: "", headingPrefix: "doc-" }
    const stream = mount(TactStreamingMarkdown, { props })
    const article = mount(TactMarkdown, { props })
    for (let i = 1; i <= source.length; i++) {
      const part = source.slice(0, i)
      await stream.setProps({ source: part, finished: false })
      await stream.setProps({ finished: true })
      await article.setProps({ source: part })
      expect(stream.element.innerHTML).toBe(article.element.innerHTML)
    }
    expect(stream.find("a").attributes("href")).toBe("https://example.org")
  })
  it("defers a host diagram renderer until the fence closes and emits the outline", async () => {
    const source = "## Diagram\n\n~~~mermaid\ngraph TD"
    const block = ({ closed, lang, code }: { closed: boolean; lang: string; code: string }) =>
      closed && lang === "mermaid" ? h("figure", code) : undefined
    const wrapper = mount(TactMarkdown, {
      props: { source, headingPrefix: "doc-", plugins: [{ block }] }
    })
    expect(wrapper.emitted("headings")?.[0]).toEqual([
      [{ id: "doc-diagram", label: "Diagram", depth: 2 }]
    ])
    expect(wrapper.find("pre").exists()).toBe(true)
    await wrapper.setProps({ source: source + "\n~~~" })
    expect(wrapper.get("figure").text()).toBe("graph TD")
  })

  it("configures typography and code controls on the streaming renderer", async () => {
    const wrapper = mount(TactStreamingMarkdown, {
      attrs: { navigation: "top" },
      props: {
        source: "# Overview\n\n## Details\n\n~~~ts\nconst x = 1\n~~~",
        finished: true,
        size: "md",
        showCodeCopy: false,
        showCodeLanguage: true
      }
    })
    expect(wrapper.find("nav").exists()).toBe(false)
    expect(wrapper.get("[data-ui-markdown]").classes()).toContain("text-base")
    expect(wrapper.find("button").exists()).toBe(false)
    expect(wrapper.text()).toContain("ts")
    await wrapper.setProps({ showCodeCopy: true })
    expect(wrapper.find("nav").exists()).toBe(false)
    expect(wrapper.find("button").exists()).toBe(true)
  })

  it("reports open fences, renders math only by opt-in and supports slots", async () => {
    const wrapper = mount(TactMarkdown, {
      props: { source: "$x$\n\n~~~mermaid\ngraph TD" },
      slots: {
        code: ({ closed, lang }: { closed: boolean; lang: string }) => h("span", lang + closed)
      }
    })
    expect(wrapper.text()).toContain("mermaidfalse")
    expect(wrapper.find(".katex").exists()).toBe(false)
    await wrapper.setProps({ plugins: [markdownMath], source: "$x$\n\n~~~mermaid\ngraph TD\n~~~" })
    expect(wrapper.find(".katex").exists()).toBe(true)
    expect(wrapper.text()).toContain("mermaidtrue")
  })
})
