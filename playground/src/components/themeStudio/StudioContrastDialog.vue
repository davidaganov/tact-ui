<script setup lang="ts">
import { formatHex, parse as parseColor } from "culori"
import { computed, ref } from "vue"
import { DialogDescription, DialogTitle } from "reka-ui"
import { Check, Moon, Sun, TriangleAlert } from "@lucide/vue"
import {
  accentForeground,
  colorScale,
  contrastRatio,
  semanticColors,
  TactButton,
  TactDialog,
  TactIcon,
  TactScrollBlock,
  TactStatusBadge,
  TactTabStrip,
  type ThemeAuditIssue,
  type ThemeAuditReport,
  type UiTheme,
  uiThemeTokens
} from "../../../../src"
import { autoDarkTone, darkDefaults } from "../../../../src/lib/design"
import { localizeAuditIssue } from "../../i18n"

interface ContrastPair {
  id: string
  label: string
  fg: string
  bg: string
  ratio: number
  pass: boolean
}

const props = defineProps<{
  theme: UiTheme
  scheme: "light" | "dark"
  report: ThemeAuditReport
  lang: "en" | "ru"
}>()

const open = defineModel<boolean>("open", { default: false })
const emit = defineEmits<{ selectIssue: [issue: ThemeAuditIssue] }>()

const mode = ref<"light" | "dark">(props.scheme)
const filter = ref<"all" | "issues">("all")

const copy = {
  en: {
    title: "Contrast & Theme Audit",
    description: "WCAG 2.2 AA (≥ 4.5:1) contrast pairs and live design-system contract checks.",
    all: "All pairs",
    issuesOnly: "Issues only",
    pass: "Pass",
    fail: "Fail",
    auditFindings: "Audit findings",
    noIssues: "All theme contract checks passed (100/100)."
  },
  ru: {
    title: "Контраст и аудит темы",
    description: "Пары контраста WCAG 2.2 AA (≥ 4.5:1) и проверки контракта дизайн-системы.",
    all: "Все пары",
    issuesOnly: "Только проблемы",
    pass: "Ок",
    fail: "Низкий",
    auditFindings: "Замечания аудита",
    noIssues: "Все проверки дизайн-системы пройдены (100/100)."
  }
} as const

const toHex = (value: string | undefined, fallback: string) => {
  if (!value) return fallback
  const parsed = parseColor(value)
  return parsed ? (formatHex(parsed) ?? fallback) : fallback
}

const pairs = computed<ContrastPair[]>(() => {
  const isDark = mode.value === "dark"
  const tokens: Record<string, string> = uiThemeTokens(props.theme)
  const bgSurface = toHex(
    isDark ? tokens["--ui-dark-surface"] : tokens["--ui-surface"],
    isDark ? "#141417" : "#ffffff"
  )
  const fgPrimary = toHex(
    isDark ? tokens["--ui-dark-fg"] : tokens["--ui-fg-900"],
    isDark ? "#f4f4f6" : "#18181b"
  )
  const fgMuted = toHex(
    isDark ? tokens["--ui-dark-fg-500"] : tokens["--ui-fg-500"],
    isDark ? "#a1a1aa" : "#52525b"
  )

  const roleMap: Record<string, string> = {
    primary: isDark ? autoDarkTone(props.theme.accent) : props.theme.accent,
    ...semanticColors,
    ...(isDark ? darkDefaults : {}),
    ...props.theme.colors,
    ...(isDark ? props.theme.darkColors : {})
  }

  const list: ContrastPair[] = [
    {
      id: "surface-fg",
      label: "Surface / Text",
      fg: fgPrimary,
      bg: bgSurface,
      ratio: contrastRatio(fgPrimary, bgSurface),
      pass: contrastRatio(fgPrimary, bgSurface) >= 4.5
    },
    {
      id: "surface-muted",
      label: "Surface / Muted",
      fg: fgMuted,
      bg: bgSurface,
      ratio: contrastRatio(fgMuted, bgSurface),
      pass: contrastRatio(fgMuted, bgSurface) >= 4.5
    }
  ]

  for (const role of ["primary", "secondary", "success", "warning", "danger", "info"]) {
    const hex = roleMap[role]
    if (!hex) continue
    const onSolid = accentForeground(hex)
    const solidRatio = contrastRatio(hex, onSolid)
    list.push({
      id: `${role}-solid`,
      label: `${role[0]!.toUpperCase()}${role.slice(1)} solid`,
      fg: onSolid,
      bg: hex,
      ratio: solidRatio,
      pass: solidRatio >= 4.5
    })

    const shades = colorScale(hex, props.theme.saturation)
    const softFg = shades[isDark ? 2 : 7]!
    const softBg = shades[isDark ? 10 : 0]!
    const softRatio = contrastRatio(softFg, softBg)
    list.push({
      id: `${role}-soft`,
      label: `${role[0]!.toUpperCase()}${role.slice(1)} soft`,
      fg: softFg,
      bg: softBg,
      ratio: softRatio,
      pass: softRatio >= 4.5
    })
  }

  return list
})

const visiblePairs = computed(() =>
  filter.value === "issues" ? pairs.value.filter((pair) => !pair.pass) : pairs.value
)

const passedCount = computed(() => pairs.value.filter((p) => p.pass).length)

const handleSelectIssue = (issue: ThemeAuditIssue) => {
  open.value = false
  emit("selectIssue", issue)
}
</script>

<template>
  <tact-dialog
    v-model="open"
    max-width="max-w-2xl"
  >
    <div class="space-y-4">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div>
          <dialog-title class="text-h4 text-fg-900 font-semibold">
            {{ copy[props.lang].title }}
          </dialog-title>
          <dialog-description class="text-body-sm text-fg-500 mt-0.5">
            {{ copy[props.lang].description }}
          </dialog-description>
        </div>
        <div class="flex items-center gap-2">
          <tact-status-badge
            size="sm"
            variant="soft"
            :color="passedCount === pairs.length ? 'success' : 'warning'"
            :label="`${passedCount} / ${pairs.length} AA`"
          />
          <tact-button
            size="xs"
            color="neutral"
            variant="outline"
            :icon="mode === 'dark' ? Sun : Moon"
            :aria-label="mode === 'dark' ? 'Light' : 'Dark'"
            @click="mode = mode === 'dark' ? 'light' : 'dark'"
          />
        </div>
      </div>

      <tact-tab-strip
        v-model="filter"
        size="sm"
        variant="segmented"
        :options="[
          { value: 'all', label: `${copy[props.lang].all} (${pairs.length})` },
          {
            value: 'issues',
            label: `${copy[props.lang].issuesOnly} (${pairs.length - passedCount})`
          }
        ]"
      />

      <tact-scroll-block
        class="max-h-[36dvh]"
        type="hover"
      >
        <div class="grid grid-cols-1 gap-2 pr-3 sm:grid-cols-2">
          <div
            v-for="pair in visiblePairs"
            :key="pair.id"
            class="border-border-200 bg-surface flex items-center justify-between gap-3 rounded-lg border p-2.5"
          >
            <div class="flex min-w-0 items-center gap-2.5">
              <span
                class="border-border-200 flex size-9 shrink-0 items-center justify-center rounded-md border text-xs font-semibold"
                :style="{ backgroundColor: pair.bg, color: pair.fg }"
              >
                Aa
              </span>
              <div class="min-w-0">
                <p class="text-fg truncate text-xs font-medium">{{ pair.label }}</p>
                <p class="text-fg-500 font-mono text-[11px] tabular-nums">
                  {{ pair.ratio.toFixed(2) }}:1
                </p>
              </div>
            </div>
            <tact-status-badge
              size="xxs"
              variant="soft"
              :color="pair.pass ? 'success' : 'danger'"
              :label="pair.pass ? copy[props.lang].pass : copy[props.lang].fail"
            />
          </div>
        </div>
      </tact-scroll-block>

      <div class="border-border-200 space-y-2 border-t pt-3">
        <div class="flex items-center justify-between">
          <h3 class="text-fg text-xs font-semibold">
            {{ copy[props.lang].auditFindings }} ({{ props.report.issues.length }})
          </h3>
          <span class="text-fg-500 font-mono text-xs tabular-nums">
            Score {{ props.report.score }}/100
          </span>
        </div>

        <p
          v-if="props.report.issues.length === 0"
          class="text-success-ink flex items-center gap-1.5 text-xs"
        >
          <tact-icon
            :icon="Check"
            :size="14"
          />
          <span>{{ copy[props.lang].noIssues }}</span>
        </p>

        <tact-scroll-block
          v-else
          class="max-h-36"
          type="hover"
        >
          <div class="space-y-1.5 pr-3">
            <button
              v-for="issue in props.report.issues"
              :key="[issue.code, issue.role, issue.scheme].join(':')"
              type="button"
              class="border-border-200 hover:bg-surface-100 flex w-full cursor-pointer items-start gap-2 rounded-md border p-2 text-start text-xs transition-colors"
              @click="() => handleSelectIssue(issue)"
            >
              <tact-icon
                :icon="TriangleAlert"
                :size="14"
                class="text-warning-ink mt-0.5 shrink-0"
              />
              <span class="min-w-0">
                <strong class="text-fg block font-medium">
                  {{ localizeAuditIssue(issue, props.lang).title }}
                </strong>
                <span class="text-fg-500 block">
                  {{ localizeAuditIssue(issue, props.lang).detail }}
                </span>
              </span>
            </button>
          </div>
        </tact-scroll-block>
      </div>
    </div>
  </tact-dialog>
</template>
