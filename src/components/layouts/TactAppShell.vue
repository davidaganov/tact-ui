<script setup lang="ts">
import { computed, useSlots } from "vue"
import { useUiParts } from "../../composables/useUiParts"
import type { ShellVariant, UiParts } from "../../types"

const props = withDefaults(defineProps<{ ui?: UiParts<"AppShell">; variant?: ShellVariant }>(), {
  ui: undefined,
  variant: "sidebar"
})
const slots = useSlots()
const mobile = computed(() => props.variant === "mobile")
const side = computed(
  () => Boolean(slots.navigation) && props.variant !== "topbar" && !mobile.value
)
const floating = computed(() => props.variant === "floating")
const workspace = computed(() => props.variant === "workspace")
const part = useUiParts("AppShell", props)
</script>
<template>
  <div
    :class="
      part(
        'root',
        'ui-background @container/shell bg-background text-fg flex min-w-0 flex-col',
        mobile && 'min-h-dvh'
      )
    "
  >
    <div
      :class="[
        'flex min-w-0 flex-1 flex-col',
        floating ? 'gap-3 p-3' : '',
        mobile && 'mx-auto w-full max-w-md',
        side && '@2xl/shell:grid @2xl/shell:grid-cols-[auto_minmax(0,1fr)]',
        side && ($slots.header ? '@2xl/shell:grid-rows-[auto_1fr]' : '@2xl/shell:grid-rows-[1fr]')
      ]"
    >
      <header
        v-if="$slots.header"
        :class="
          part(
            'header',
            'flex flex-wrap items-center justify-between gap-3 px-4 py-3',
            mobile
              ? 'bg-background/90 sticky top-0 z-(--ui-z-sticky) backdrop-blur-md'
              : 'bg-surface',
            floating ? 'ui-panel rounded-xl' : !mobile && 'border-b border-border-200',
            side && '@2xl/shell:col-start-2'
          )
        "
      >
        <slot name="header" />
      </header>
      <nav
        v-if="$slots.navigation && !mobile"
        :class="
          part(
            'navigation',
            'flex gap-1 overflow-x-auto p-2 bg-surface',
            side &&
              '@2xl/shell:col-start-1 @2xl/shell:row-start-1 @2xl/shell:flex-col @2xl/shell:w-48',
            side && $slots.header && '@2xl/shell:row-span-2',
            floating ? 'ui-panel rounded-xl' : 'border-border-200 border-b',
            side && !floating && '@2xl/shell:border-e @2xl/shell:border-b-0'
          )
        "
      >
        <slot name="navigation" />
      </nav>
      <div
        :class="[
          'grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)]',
          side && '@2xl/shell:col-start-2',
          workspace && $slots.aside && '@3xl/shell:grid-cols-[minmax(0,1fr)_14rem]'
        ]"
      >
        <div
          :class="
            part(
              'main',
              'min-w-0',
              !floating && 'p-4',
              mobile && 'flex flex-col gap-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))]',
              props.variant === 'topbar' && 'mx-auto w-full max-w-5xl'
            )
          "
        >
          <slot />
        </div>
        <aside
          v-if="$slots.aside"
          :class="
            part(
              'aside',
              'min-w-0 border-border-200 bg-surface p-4',
              workspace ? 'border-t @3xl/shell:border-t-0 @3xl/shell:border-s' : 'border-t'
            )
          "
        >
          <slot name="aside" />
        </aside>
      </div>
      <nav
        v-if="$slots.navigation && mobile"
        :class="
          part(
            'navigation',
            'border-border-100 bg-surface/95 sticky bottom-0 z-(--ui-z-sticky) flex items-center justify-around gap-1 border-t px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-md'
          )
        "
      >
        <slot name="navigation" />
      </nav>
      <footer
        v-if="$slots.footer"
        :class="part('footer', 'col-span-full min-w-0')"
      >
        <slot name="footer" />
      </footer>
    </div>
  </div>
</template>
