<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from "vue"
import { useEventListener, useResizeObserver } from "@vueuse/core"
import { useUiParts } from "../../composables/useUiParts"
import { cn } from "../../lib/cn"
import type { TableOfContentsItem, UiParts } from "../../types"

const props = defineProps<{
  items: readonly TableOfContentsItem[]
  label: string
  scrollContainer?: HTMLElement | null
  offset?: number
  linkFor?: (id: string) => string
  ui?: UiParts<"TableOfContents">
}>()
const part = useUiParts("TableOfContents", props)
const nav = useTemplateRef<HTMLElement>("nav")
const active = ref<string[]>([])
const marker = ref({ top: "0px", height: "0px" })
const scrollTarget = computed(
  () => props.scrollContainer ?? (typeof window === "undefined" ? undefined : window)
)
let frame: number | undefined

const update = () => {
  frame = undefined
  if (!nav.value) return
  const bounds = props.scrollContainer?.getBoundingClientRect()
  const top = (bounds?.top ?? 0) + (props.offset ?? 0)
  const bottom = bounds?.bottom ?? window.innerHeight
  const headings = (props.items ?? []).flatMap((item) => {
    const heading = document.getElementById(item.id)
    return heading && (!props.scrollContainer || props.scrollContainer.contains(heading))
      ? [{ id: item.id, top: heading.getBoundingClientRect().top }]
      : []
  })
  active.value = headings
    .filter(
      (heading, index) => heading.top < bottom && (headings[index + 1]?.top ?? Infinity) > top
    )
    .map((heading) => heading.id)
  const fallback = [...headings].reverse().find((heading) => heading.top <= top) ?? headings[0]
  if (!active.value.length && fallback) active.value = [fallback.id]
  const links = Array.from(nav.value.querySelectorAll<HTMLElement>("[data-toc-active]"))
  // Read positions from the current active IDs rather than waiting for a Vue DOM update.
  const current = links.filter((link) => active.value.includes(link.dataset.tocActive ?? ""))
  const first = current[0]
  const last = current.at(-1)
  marker.value =
    first && last
      ? {
          top: `${first.offsetTop}px`,
          height: `${last.offsetTop + last.offsetHeight - first.offsetTop}px`
        }
      : { top: "0px", height: "0px" }
}

const schedule = () => {
  if (typeof window !== "undefined" && frame === undefined)
    frame = window.requestAnimationFrame(update)
}

const navigate = (event: MouseEvent, id: string) => {
  if (
    !props.linkFor ||
    props.linkFor(id) !== window.location.hash ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
  )
    return
  const heading = document.getElementById(id)
  if (!heading || (props.scrollContainer && !props.scrollContainer.contains(heading))) return
  event.preventDefault()
  heading.scrollIntoView({ block: "start" })
  heading.focus({ preventScroll: true })
}

useEventListener(scrollTarget, "scroll", schedule, { passive: true })
useEventListener("resize", schedule, { passive: true })
useResizeObserver(nav, schedule)
watch(() => [props.items, props.scrollContainer, props.offset], schedule, { flush: "post" })
onMounted(schedule)
onBeforeUnmount(() => {
  if (frame !== undefined) window.cancelAnimationFrame(frame)
})
</script>

<template>
  <nav
    ref="nav"
    :aria-label="props.label"
    :class="part('root', 'relative ps-4')"
  >
    <div
      aria-hidden="true"
      :class="part('rail', 'bg-border-200 absolute inset-y-0 start-1 w-px')"
    />
    <div
      aria-hidden="true"
      :class="
        part(
          'indicator',
          'bg-primary absolute start-1 w-px motion-safe:transition-[top,height] duration-fast'
        )
      "
      :style="marker"
    />
    <a
      v-for="item in props.items"
      :key="item.id"
      :href="props.linkFor?.(item.id) ?? '#' + encodeURIComponent(item.id)"
      :data-toc-active="item.id"
      @click="navigate($event, item.id)"
      :aria-current="active[0] === item.id ? 'location' : undefined"
      :class="
        cn(
          part(
            'link',
            'text-fg-500 hover:bg-surface-hover block rounded-sm px-2 py-1 text-sm wrap-anywhere transition-colors focus-visible:ring-primary focus-visible:ring-2 focus-visible:ring-inset focus-visible:outline-none',
            item.depth && 'text-xs'
          ),
          active.includes(item.id) && part('active', 'text-fg font-medium')
        )
      "
      :style="{ paddingInlineStart: `calc(var(--spacing, 4px) * ${2 + 3 * (item.depth ?? 0)})` }"
    >
      {{ item.label }}
    </a>
  </nav>
</template>
