<script setup lang="ts">
import { computed } from "vue"
import { useUiKitConfig } from "../composables/useUiKitConfig"

export interface MotionMarqueeItem {
  id: string
  label: string
  meta?: string
}

const props = withDefaults(
  defineProps<{
    items?: readonly (MotionMarqueeItem | string)[]
    speed?: number
    direction?: "left" | "right"
    pauseOnHover?: boolean
    gradientFade?: boolean
    gap?: number
    ariaLabel?: string
  }>(),
  {
    items: () => [],
    speed: 24,
    direction: "left",
    pauseOnHover: true,
    gradientFade: true,
    gap: 12,
    ariaLabel: undefined
  }
)

const { messages } = useUiKitConfig()

const normalizedItems = computed<MotionMarqueeItem[]>(() =>
  props.items.map((entry, idx) =>
    typeof entry === "string" ? { id: `mq-${idx}`, label: entry } : entry
  )
)

const trackStyle = computed(() => ({
  "--marquee-duration": `${Math.max(4, props.speed)}s`,
  "--marquee-gap": `${Math.max(4, props.gap)}px`,
  animationDirection: props.direction === "right" ? "reverse" : "normal"
}))
</script>

<template>
  <div
    role="region"
    class="tact-marquee group relative w-full min-w-0 overflow-hidden select-none"
    :class="[
      props.gradientFade ? 'tact-marquee-fade' : '',
      props.pauseOnHover ? 'tact-marquee-pausable' : ''
    ]"
    :aria-label="props.ariaLabel ?? messages.motion?.marquee ?? 'Scrolling marquee'"
  >
    <div
      class="tact-marquee-track flex w-max items-center"
      :style="trackStyle"
    >
      <div
        v-for="copy in 2"
        :key="copy"
        class="tact-marquee-segment flex shrink-0 items-center"
        :aria-hidden="copy === 2 ? 'true' : undefined"
      >
        <slot v-if="$slots.default" />
        <template v-else>
          <div
            v-for="(item, index) in normalizedItems"
            :key="`${copy}-${item.id}`"
            class="shrink-0"
          >
            <slot
              name="item"
              :item="item"
              :index="index"
            >
              <div
                class="border-border-200 bg-surface flex items-center gap-2 rounded-(--ui-radius-md) border px-3.5 py-2 shadow-1"
              >
                <span class="text-fg text-sm font-medium whitespace-nowrap">
                  {{ item.label }}
                </span>
                <span
                  v-if="item.meta"
                  class="bg-surface-100 text-fg-500 rounded-full px-2 py-0.5 text-[11px] font-medium whitespace-nowrap"
                >
                  {{ item.meta }}
                </span>
              </div>
            </slot>
          </div>
        </template>
      </div>
    </div>
  </div>
</template>

<style scoped>
@keyframes tact-marquee-scroll {
  from {
    transform: translate3d(0, 0, 0);
  }
  to {
    transform: translate3d(-50%, 0, 0);
  }
}

.tact-marquee-track {
  animation: tact-marquee-scroll var(--marquee-duration, 24s) linear infinite;
  will-change: transform;
}

.tact-marquee-segment {
  gap: var(--marquee-gap, 12px);
  padding-inline-end: var(--marquee-gap, 12px);
}

.tact-marquee-pausable:hover .tact-marquee-track,
.tact-marquee-pausable:focus-within .tact-marquee-track {
  animation-play-state: paused;
}

.tact-marquee-fade {
  mask-image: linear-gradient(to right, transparent 0%, black 8%, black 92%, transparent 100%);
  -webkit-mask-image: linear-gradient(
    to right,
    transparent 0%,
    black 8%,
    black 92%,
    transparent 100%
  );
}

@media (prefers-reduced-motion: reduce) {
  .tact-marquee-track {
    animation: none;
  }
}
</style>
