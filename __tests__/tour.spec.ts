import { mount } from "@vue/test-utils"
import { describe, expect, it, vi } from "vitest"
import { createSSRApp, effectScope, h, nextTick } from "vue"
import { renderToString } from "vue/server-renderer"
import { TactHotspot } from "../src"
import { TactTour, type TourOptions, useTactTour } from "../src/tour"

const base: TourOptions = {
  tourId: "test",
  steps: [
    { id: "a", title: "First", target: "body" },
    { id: "b", title: "Last", target: () => document.body }
  ]
}
const setup = (options: Partial<TourOptions> = {}) => {
  const scope = effectScope()
  const tour = scope.run(() => useTactTour({ ...base, ...options }))!
  return { ...tour, dispose: () => scope.stop() }
}
describe("Tour", () => {
  it("blocks auto-start and imperative starts while disabled", async () => {
    const beforeEnter = vi.fn()
    const wrapper = mount(TactTour, {
      props: {
        ...base,
        steps: [{ ...base.steps[0], beforeEnter }],
        modelValue: true,
        disabled: true
      }
    })
    try {
      await wrapper.vm.start()
      expect(beforeEnter).not.toHaveBeenCalled()
      expect(wrapper.emitted("update:modelValue")).toContainEqual([false])
      await wrapper.setProps({ disabled: false, modelValue: false })
      await wrapper.vm.start()
      expect(beforeEnter).toHaveBeenCalledOnce()
      await wrapper.setProps({ disabled: true })
      expect(wrapper.vm.state).toBe("cancelled")
    } finally {
      wrapper.unmount()
    }
  })
  it("renders both entries without a browser overlay on the server", async () => {
    const html = await renderToString(
      createSSRApp({
        render: () => [
          h(TactTour, { ...base, modelValue: true }),
          h(TactHotspot, { label: "Help" })
        ]
      })
    )
    expect(html).not.toContain("data-tour-overlay")
    expect(html).toContain("Help")
  })
  it("cancels stale hooks, restarts and completes", async () => {
    const tour = setup({
      steps: [{ ...base.steps[0], beforeEnter: () => new Promise<void>(() => {}) }, base.steps[1]]
    })
    const pending = tour.start()
    await tour.next()
    await pending
    expect(tour.index.value).toBe(1)
    tour.next()
    expect(tour.state.value).toBe("completed")
    await tour.start("b")
    tour.close()
    expect(tour.state.value).toBe("cancelled")
    tour.dispose()
  })
  it("skips absent or detached targets", async () => {
    const node = document.createElement("button")
    document.body.append(node)
    const tour = setup({ timeout: 5, steps: [{ ...base.steps[0], target: () => node }] })
    await tour.start()
    await nextTick()
    node.remove()
    await new Promise((resolve) => setTimeout(resolve, 10))
    expect(tour.state.value).toBe("skipped")
    await tour.start()
    expect(tour.state.value).toBe("skipped")
    tour.dispose()
  })
  it("resumes by id and survives blocked storage", async () => {
    const store = new Map<string, string>()
    const storage = {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (k: string, v: string) => store.set(k, v),
      removeItem: (k: string) => store.delete(k)
    }
    const tour = setup({ persist: true, storage, userKey: "user" })
    await tour.start("b")
    tour.close()
    await tour.start()
    expect(tour.index.value).toBe(1)
    tour.reset()
    expect(store.size).toBe(0)
    tour.dispose()
    const onError = vi.fn()
    const blocked = setup({
      persist: true,
      onError,
      storage: {
        ...storage,
        getItem: () => {
          throw Error("blocked")
        }
      }
    })
    await blocked.start()
    expect(onError).toHaveBeenCalled()
    expect(blocked.state.value).toBe("active")
    blocked.dispose()
  })
})

it("waits across a route change and cancels when disposed", async () => {
  const el = document.createElement("button")
  const tour = setup({
    steps: [
      {
        ...base.steps[0],
        beforeEnter: async () => {
          await nextTick()
          document.body.append(el)
        },
        target: () => el
      }
    ]
  })
  await tour.start()
  expect(tour.target.value).toBe(el)
  tour.dispose()
  el.remove()
  const hook = vi.fn()
  const pending = setup({
    steps: [
      { ...base.steps[0], beforeEnter: () => new Promise<void>(() => {}) },
      { ...base.steps[1], beforeEnter: hook }
    ]
  })
  const task = pending.start()
  pending.dispose()
  await task
  expect(hook).not.toHaveBeenCalled()
})

it("shares opt-out across tours for one user only", async () => {
  const store = new Map<string, string>()
  const storage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => store.set(k, v),
    removeItem: (k: string) => store.delete(k)
  }
  const first = setup({ persist: true, userKey: "a", storage })
  const second = setup({ persist: true, userKey: "a", tourId: "other", storage })
  const other = setup({ persist: true, userKey: "b", storage })
  first.setDisabled(true)
  await second.start()
  expect(second.state.value).toBe("skipped")
  await other.start()
  expect(other.state.value).toBe("active")
  second.setDisabled(false)
  await first.start()
  expect(first.state.value).toBe("active")
  for (const tour of [first, second, other]) tour.dispose()
})
