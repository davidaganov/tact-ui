<script setup lang="ts">
import { useToast } from "../../../composables/useToast"
import type { ToastItem, ToastPosition } from "../../../types"
import TactToastItem from "./TactToastItem.vue"

const POSITIONS: ToastPosition[] = [
  "top",
  "bottom",
  "left",
  "right",
  "top-left",
  "top-right",
  "bottom-left",
  "bottom-right"
]

const TRANSITION_MAP: Record<ToastPosition, string> = {
  top: "toast-slide-down",
  bottom: "toast-slide-up",
  left: "toast-slide-right",
  right: "toast-slide-left",
  "top-left": "toast-slide-down",
  "top-right": "toast-slide-down",
  "bottom-left": "toast-slide-up",
  "bottom-right": "toast-slide-up"
}

const CONTAINER_STYLE_MAP: Record<ToastPosition, Record<string, string>> = {
  top: { top: "20px", left: "50%", transform: "translateX(-50%)" },
  bottom: { bottom: "20px", left: "50%", transform: "translateX(-50%)" },
  left: { left: "20px", top: "50%", transform: "translateY(-50%)" },
  right: { right: "20px", top: "50%", transform: "translateY(-50%)" },
  "top-left": { top: "20px", left: "20px" },
  "top-right": { top: "20px", right: "20px" },
  "bottom-left": { bottom: "20px", left: "20px" },
  "bottom-right": { bottom: "20px", right: "20px" }
}

const toastStore = useToast()

const getToastsByPosition = (position: ToastPosition): readonly ToastItem[] => {
  return toastStore.byPosition.value(position)
}

const getTransitionName = (position: ToastPosition): string => TRANSITION_MAP[position]
const getContainerStyle = (position: ToastPosition): Record<string, string> =>
  CONTAINER_STYLE_MAP[position]

// A message waits while the pointer or the focus is on it
let hovered: string | undefined
const pointerEnter = (id: string) => {
  hovered = id
  toastStore.pause(id)
}
const pointerLeave = (id: string, event: PointerEvent) => {
  hovered = undefined
  const toast = event.currentTarget
  if (toast instanceof HTMLElement && toast.contains(document.activeElement)) return
  toastStore.resume(id)
}

let previous: HTMLElement | undefined
const focusIn = (id: string, event: FocusEvent) => {
  if (
    event.relatedTarget instanceof HTMLElement &&
    !event.relatedTarget.closest("[data-ui-toasts]")
  )
    previous = event.relatedTarget
  toastStore.pause(id)
}
const focusOut = (id: string, event: FocusEvent) => {
  if (
    event.currentTarget instanceof HTMLElement &&
    event.relatedTarget instanceof Node &&
    event.currentTarget.contains(event.relatedTarget)
  )
    return
  if (hovered !== id) toastStore.resume(id)
}
const handleCloseToast = (id: string): void => {
  const inside = document.activeElement?.closest("[data-ui-toasts]")
  toastStore.close(id)
  if (inside && previous?.isConnected) previous.focus()
}
</script>

<template>
  <div
    class="pointer-events-none fixed inset-0 z-(--ui-z-toast) h-full w-full"
    data-testid="toast-container"
    data-ui-toasts
  >
    <div
      v-for="position in POSITIONS"
      :key="position"
      class="pointer-events-auto absolute flex w-80 max-w-[calc(100vw-2.5rem)] flex-col gap-2"
      data-testid="toast-position-container"
      :style="getContainerStyle(position)"
    >
      <transition-group
        tag="div"
        class="flex flex-col gap-2"
        :name="getTransitionName(position)"
      >
        <tact-toast-item
          v-for="toast in getToastsByPosition(position)"
          :key="toast.id"
          :toast="toast"
          @pointerenter="() => pointerEnter(toast.id)"
          @pointerleave="(event: PointerEvent) => pointerLeave(toast.id, event)"
          @focusin="(event: FocusEvent) => focusIn(toast.id, event)"
          @focusout="(event: FocusEvent) => focusOut(toast.id, event)"
          @close="handleCloseToast"
        />
      </transition-group>
    </div>
  </div>
</template>

<style scoped>
.toast-slide-up-enter-active,
.toast-slide-up-leave-active,
.toast-slide-down-enter-active,
.toast-slide-down-leave-active,
.toast-slide-left-enter-active,
.toast-slide-left-leave-active,
.toast-slide-right-enter-active,
.toast-slide-right-leave-active {
  transition: all 0.25s ease-out;
}

.toast-slide-up-enter-from,
.toast-slide-up-leave-to {
  opacity: 0;
  transform: translateY(100%);
}

.toast-slide-down-enter-from,
.toast-slide-down-leave-to {
  opacity: 0;
  transform: translateY(-100%);
}

.toast-slide-left-enter-from,
.toast-slide-left-leave-to {
  opacity: 0;
  transform: translateX(100%);
}

.toast-slide-right-enter-from,
.toast-slide-right-leave-to {
  opacity: 0;
  transform: translateX(-100%);
}
</style>
