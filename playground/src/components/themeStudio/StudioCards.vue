<script setup lang="ts">
import { ref } from "vue"
import { Bell, CreditCard, Shield, TrendingUp, Users } from "@lucide/vue"
import {
  TactAvatar,
  TactButton,
  TactCalendar,
  TactCard,
  TactInput,
  TactMetricCard,
  TactProgressBar,
  TactRating,
  TactSelect,
  TactStatusBadge,
  TactSwitch
} from "../../../../src"
import { TactBarChart, TactDonutChart, TactLineChart } from "../../../../src/charts"

const email = ref("alex@tactui.dev")
const plan = ref("pro")
const alertsOn = ref(true)
const digestOn = ref(false)
const analyticsOn = ref(true)
const rating = ref(4)
const calendarDate = ref("2026-12-27")

const members = [
  { name: "Maya Lin", role: "Design lead", status: "Active", initials: "ML" },
  { name: "Leo Park", role: "Frontend", status: "Review", initials: "LP" },
  { name: "Nora Berg", role: "Product", status: "Active", initials: "NB" }
]

const weeklyLabels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
const revenueSeries = [
  { key: "rev", label: "Revenue", color: "primary" as const, data: [42, 68, 54, 81, 63, 92, 78] }
]
const latencySeries = [
  { key: "p50", label: "p50", color: "secondary" as const, data: [24, 28, 22, 26, 20, 23, 19] },
  { key: "p95", label: "p95", color: "primary" as const, data: [64, 72, 58, 69, 52, 60, 48] }
]
const sourceData = [
  { name: "Direct", value: 44, color: "primary" as const },
  { name: "Organic", value: 32, color: "secondary" as const },
  { name: "Referral", value: 24, color: "info" as const }
]
</script>

<template>
  <div class="mx-auto max-w-6xl space-y-5 p-6">
    <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <tact-metric-card
        data-inspect-component="Card"
        label="Monthly revenue"
        value="$48,290"
        change="+14.2% vs last month"
        :icon="CreditCard"
      />
      <tact-metric-card
        data-inspect-component="Card"
        label="Active seats"
        value="1,284"
        change="+68 this week"
        :icon="Users"
      />
      <tact-metric-card
        data-inspect-component="Card"
        label="Conversion"
        value="4.8%"
        change="+0.6% WoW"
        :icon="TrendingUp"
      />
      <tact-metric-card
        data-inspect-component="Card"
        label="Uptime SLA"
        value="99.98%"
        change="0 incidents"
        :icon="Shield"
      />
    </div>

    <div class="grid gap-4 lg:grid-cols-3">
      <tact-card
        data-inspect-component="Card"
        class="space-y-3 lg:col-span-2"
      >
        <div class="flex items-center justify-between gap-2">
          <div>
            <h2 class="text-h5 text-fg-900 font-semibold">Weekly revenue</h2>
            <p class="text-fg-500 text-xs">Net subscriptions across all regions</p>
          </div>
          <tact-status-badge
            data-inspect-component="StatusBadge"
            size="xs"
            variant="soft"
            color="success"
            label="+18.4%"
          />
        </div>
        <tact-bar-chart
          data-inspect-component="BarChart"
          :labels="weeklyLabels"
          :series="revenueSeries"
          height="190px"
          aria-label="Weekly revenue"
        />
      </tact-card>

      <tact-card
        data-inspect-component="Card"
        class="space-y-3"
      >
        <div>
          <h2 class="text-h5 text-fg-900 font-semibold">Traffic sources</h2>
          <p class="text-fg-500 text-xs">Share of active sessions</p>
        </div>
        <tact-donut-chart
          data-inspect-component="DonutChart"
          :data="sourceData"
          height="190px"
          aria-label="Traffic sources"
        />
      </tact-card>
    </div>

    <div class="grid gap-4 lg:grid-cols-3">
      <tact-card
        data-inspect-component="Card"
        class="space-y-4"
      >
        <div>
          <h2 class="text-h5 text-fg-900 font-semibold">Create workspace</h2>
          <p class="text-body-sm text-fg-500 mt-0.5">
            Configure billing tier and invite your team.
          </p>
        </div>
        <tact-input
          v-model="email"
          data-inspect-component="Input"
          label="Work email"
          placeholder="name@company.com"
        />
        <tact-select
          v-model="plan"
          data-inspect-component="Select"
          label="Plan"
          :options="[
            { value: 'starter', label: 'Starter · Free' },
            { value: 'pro', label: 'Pro · $29 / mo' },
            { value: 'enterprise', label: 'Enterprise · Custom' }
          ]"
        />
        <div class="flex justify-end gap-2 pt-1">
          <tact-button
            data-inspect-component="Button"
            variant="outline"
            color="neutral"
          >
            Cancel
          </tact-button>
          <tact-button data-inspect-component="Button">Continue</tact-button>
        </div>
      </tact-card>

      <tact-card
        data-inspect-component="Card"
        class="space-y-4"
      >
        <div class="flex items-center justify-between">
          <h2 class="text-h5 text-fg-900 font-semibold">Team members</h2>
          <tact-status-badge
            data-inspect-component="StatusBadge"
            size="xs"
            variant="soft"
            color="primary"
            label="3 online"
          />
        </div>
        <div class="divide-border-100 divide-y">
          <div
            v-for="member in members"
            :key="member.name"
            class="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
          >
            <div class="flex items-center gap-3">
              <tact-avatar
                data-inspect-component="Avatar"
                compact
                action-mode="none"
                size-class="size-8"
              >
                <template #fallback>{{ member.initials }}</template>
              </tact-avatar>
              <div>
                <p class="text-body-sm text-fg-900 font-medium">{{ member.name }}</p>
                <p class="text-fg-500 text-xs">{{ member.role }}</p>
              </div>
            </div>
            <tact-status-badge
              data-inspect-component="StatusBadge"
              size="xxs"
              variant="soft"
              :color="member.status === 'Active' ? 'success' : 'warning'"
              :label="member.status"
            />
          </div>
        </div>
      </tact-card>

      <div class="flex justify-center">
        <tact-calendar
          data-inspect-component="Calendar"
          v-model="calendarDate"
          class="w-full"
        />
      </div>
    </div>

    <div class="grid gap-4 lg:grid-cols-3">
      <tact-card
        data-inspect-component="Card"
        class="space-y-3"
      >
        <div class="flex items-center gap-2">
          <bell class="text-fg-500 size-4" />
          <h2 class="text-h5 text-fg-900 font-semibold">Preferences</h2>
        </div>
        <div class="flex items-center justify-between gap-3">
          <div>
            <p class="text-body-sm text-fg-900 font-medium">Deploy alerts</p>
            <p class="text-fg-500 text-xs">Notify when a release completes.</p>
          </div>
          <tact-switch
            data-inspect-component="Switch"
            v-model="alertsOn"
            aria-label="Deploy alerts"
          />
        </div>
        <div class="flex items-center justify-between gap-3">
          <div>
            <p class="text-body-sm text-fg-900 font-medium">Weekly digest</p>
            <p class="text-fg-500 text-xs">Metrics summary every Monday.</p>
          </div>
          <tact-switch
            data-inspect-component="Switch"
            v-model="digestOn"
            aria-label="Weekly digest"
          />
        </div>
        <div class="flex items-center justify-between gap-3">
          <div>
            <p class="text-body-sm text-fg-900 font-medium">Usage analytics</p>
            <p class="text-fg-500 text-xs">Help improve theme defaults.</p>
          </div>
          <tact-switch
            data-inspect-component="Switch"
            v-model="analyticsOn"
            aria-label="Usage analytics"
          />
        </div>
      </tact-card>

      <tact-card
        data-inspect-component="Card"
        class="space-y-3"
      >
        <div>
          <h2 class="text-h5 text-fg-900 font-semibold">API latency</h2>
          <p class="text-fg-500 text-xs">Median vs p95 response time (ms)</p>
        </div>
        <tact-line-chart
          data-inspect-component="LineChart"
          :labels="weeklyLabels"
          :series="latencySeries"
          height="140px"
          show-dots
          show-legend
          aria-label="API latency"
        />
      </tact-card>

      <tact-card
        data-inspect-component="Card"
        class="flex flex-col justify-between gap-4"
      >
        <div class="space-y-3">
          <div class="flex items-center justify-between">
            <h2 class="text-h5 text-fg-900 font-semibold">Release readiness</h2>
            <span class="text-fg-500 font-mono text-xs tabular-nums">78%</span>
          </div>
          <tact-progress-bar
            data-inspect-component="ProgressBar"
            :value="78"
            :max="100"
            label="Release readiness"
          />
        </div>
        <div class="border-border-100 flex items-center justify-between border-t pt-3">
          <span class="text-fg-500 text-xs">QA confidence</span>
          <tact-rating
            data-inspect-component="Rating"
            v-model="rating"
            label="QA confidence"
          />
        </div>
      </tact-card>
    </div>
  </div>
</template>
