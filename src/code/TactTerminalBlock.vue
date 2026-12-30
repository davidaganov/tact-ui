<script setup lang="ts">
import { computed, ref } from "vue"
import { Check, Copy, Terminal } from "@lucide/vue"
import TactButton from "../components/ui/TactButton.vue"
import { useAddonConfig } from "../composables/useAddonConfig"
import translations from "./messages.json"

export type PackageManager = "pnpm" | "npm" | "yarn" | "bun"

const MANAGERS: readonly PackageManager[] = ["pnpm", "npm", "yarn", "bun"]

const props = withDefaults(
  defineProps<{
    packageName?: string
    dev?: boolean
    commands?: Partial<Record<PackageManager, string>>
    title?: string
    showCopy?: boolean
  }>(),
  {
    packageName: "tact-ui",
    dev: false,
    commands: undefined,
    title: undefined,
    showCopy: true
  }
)

const activeManager = defineModel<PackageManager>("manager", { default: "pnpm" })
const copied = ref(false)
let copyTimer: ReturnType<typeof setTimeout> | undefined

const resolvedCommands = computed<Record<PackageManager, string>>(() => {
  const pkg = props.packageName
  const defaults: Record<PackageManager, string> = props.dev
    ? {
        pnpm: `pnpm add -D ${pkg}`,
        npm: `npm install -D ${pkg}`,
        yarn: `yarn add -D ${pkg}`,
        bun: `bun add -d ${pkg}`
      }
    : {
        pnpm: `pnpm add ${pkg}`,
        npm: `npm install ${pkg}`,
        yarn: `yarn add ${pkg}`,
        bun: `bun add ${pkg}`
      }
  return { ...defaults, ...props.commands }
})

const { messages } = useAddonConfig("code", translations)
const codeText = computed(() => messages.value.code)

const availableManagers = computed(() => {
  const own = MANAGERS.filter((manager) => props.commands?.[manager])
  return own.length ? own : MANAGERS
})
// The commands of an app do not have to include the chosen manager
const shownManager = computed(() =>
  availableManagers.value.includes(activeManager.value)
    ? activeManager.value
    : availableManagers.value[0]!
)

const currentCommand = computed(() => resolvedCommands.value[shownManager.value])

const handleSelect = (manager: PackageManager) => {
  activeManager.value = manager
}

const handleCopy = async () => {
  try {
    await navigator.clipboard.writeText(currentCommand.value)
    copied.value = true
    clearTimeout(copyTimer)
    copyTimer = setTimeout(() => {
      copied.value = false
    }, 1600)
  } catch {
    copied.value = false
  }
}
</script>

<template>
  <div
    class="border-border-200 bg-surface w-full min-w-0 overflow-hidden rounded-(--ui-card-radius) border"
  >
    <div
      class="border-border-200 bg-surface-50 flex min-h-(--ui-control-h-md) items-center justify-between gap-2 border-b px-3 py-1.5"
    >
      <div class="flex min-w-0 items-center gap-1.5">
        <terminal
          class="text-fg-500 size-3.5 shrink-0"
          aria-hidden="true"
        />
        <span
          v-if="props.title"
          class="text-fg-500 me-1 truncate text-xs font-medium"
        >
          {{ props.title }}
        </span>
        <div
          role="tablist"
          :aria-label="codeText?.packageManager ?? 'Package manager'"
          class="bg-surface-100 flex items-center gap-0.5 rounded-(--ui-radius-md) p-0.5"
        >
          <button
            v-for="manager in availableManagers"
            :key="manager"
            type="button"
            role="tab"
            :aria-selected="shownManager === manager"
            class="cursor-pointer rounded-(--ui-radius-sm) px-2 py-0.5 font-mono text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary focus-visible:outline-none"
            :class="
              shownManager === manager
                ? 'bg-surface text-fg-900 shadow-1'
                : 'text-fg-500 hover:text-fg'
            "
            @click="() => handleSelect(manager)"
          >
            {{ manager }}
          </button>
        </div>
      </div>

      <tact-button
        v-if="props.showCopy"
        size="xs"
        color="neutral"
        variant="ghost"
        :icon="copied ? Check : Copy"
        :aria-label="
          copied ? (codeText?.copied ?? 'Copied') : (codeText?.copyCommand ?? 'Copy command')
        "
        :title="copied ? (codeText?.copied ?? 'Copied') : (codeText?.copyCommand ?? 'Copy command')"
        @click="handleCopy"
      />
    </div>

    <div class="overflow-x-auto px-4 py-3 font-mono text-xs leading-6">
      <div class="flex items-center gap-2 whitespace-nowrap">
        <span
          class="text-primary font-semibold select-none"
          aria-hidden="true"
        >
          $
        </span>
        <code class="text-fg">{{ currentCommand }}</code>
      </div>
    </div>
  </div>
</template>
