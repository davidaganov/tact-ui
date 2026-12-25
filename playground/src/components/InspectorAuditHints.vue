<script setup lang="ts">
import { computed } from "vue"
import { AlertTriangle, ShieldAlert } from "@lucide/vue"
import { TactIcon, TactStatusBadge, type ThemeAuditIssue } from "../../../src"
import { localizeAuditIssue, usePlaygroundI18n } from "../i18n"

const props = defineProps<{ issues: readonly ThemeAuditIssue[] }>()
const { lang, t } = usePlaygroundI18n()

const localized = computed(() =>
  props.issues.map((issue) => ({
    ...issue,
    ...localizeAuditIssue(issue, lang.value)
  }))
)
</script>

<template>
  <div
    v-if="localized.length"
    class="space-y-1.5"
  >
    <div
      v-for="issue in localized"
      :key="issue.id"
      class="flex items-start gap-2 rounded-lg border px-2.5 py-2 text-xs"
      :class="
        issue.severity === 'error'
          ? 'border-danger/30 bg-danger-light/60'
          : 'border-warning/30 bg-warning-50/70'
      "
    >
      <span
        v-if="issue.swatch"
        class="border-border-200 mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-xs border font-mono text-[9px] font-semibold"
        :style="{ background: issue.swatch.bg, color: issue.swatch.fg }"
      >
        Aa
      </span>
      <tact-icon
        v-else
        :icon="issue.severity === 'error' ? ShieldAlert : AlertTriangle"
        :size="14"
        class="mt-0.5 shrink-0"
        :class="issue.severity === 'error' ? 'text-danger' : 'text-warning'"
      />
      <div class="min-w-0 flex-1 space-y-0.5">
        <div class="flex flex-wrap items-center justify-between gap-1">
          <span class="text-fg-900 font-medium">{{ issue.title }}</span>
          <div class="flex items-center gap-1">
            <tact-status-badge
              v-if="issue.scheme"
              size="xxs"
              color="neutral"
              variant="outline"
              :label="issue.scheme === 'dark' ? t.themes.inspector.dark : t.themes.inspector.light"
            />
            <span class="text-fg-500 font-mono text-[11px] tabular-nums">{{ issue.metric }}</span>
          </div>
        </div>
        <p class="text-fg-600 leading-snug">{{ issue.detail }}</p>
      </div>
    </div>
  </div>
</template>
