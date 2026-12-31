<script setup lang="ts">
import { computed, ref } from "vue"
import { Ellipsis, Info } from "@lucide/vue"
import {
  TactAccordion,
  TactAvatar,
  TactButton,
  TactCalendar,
  TactCard,
  TactCheckbox,
  TactDialog,
  TactDropdown,
  TactInput,
  TactMetricCard,
  TactPillGroup,
  TactPopover,
  TactProgressBar,
  TactRange,
  TactRating,
  TactSelect,
  TactStatusBadge,
  TactSwitch,
  TactToastContainer,
  useToast
} from "../../../../src"
import { TactBarChart, TactLineChart } from "../../../../src/charts"
import { TactTerminalBlock } from "../../../../src/code"
import { TactConfetti } from "../../../../src/confetti"
import { TactMotionCounter } from "../../../../src/motion"
import { TactQrCode } from "../../../../src/qr"

const props = withDefaults(defineProps<{ lang?: "en" | "ru" }>(), { lang: "en" })
const ru = computed(() => props.lang === "ru")

const toast = useToast()
const confettiRef = ref<InstanceType<typeof TactConfetti> | null>(null)

const period = ref("30d")
const periodOptions = computed(() =>
  ru.value
    ? [
        { value: "7d", label: "7 дн" },
        { value: "30d", label: "30 дн" },
        { value: "90d", label: "90 дн" }
      ]
    : [
        { value: "7d", label: "7d" },
        { value: "30d", label: "30d" },
        { value: "90d", label: "90d" }
      ]
)
const periodScale = computed(() =>
  period.value === "7d" ? 0.26 : period.value === "90d" ? 2.85 : 1
)
const netVolume = computed(() => Math.round(84210 * periodScale.value))
const payingAccounts = computed(() =>
  Math.round(642 * (period.value === "7d" ? 0.88 : period.value === "90d" ? 1.18 : 1))
)

const invoiceDialogOpen = ref(false)
const invoiceCustomer = ref("Northwind Labs")
const invoiceAmount = ref("$1,480")

const email = ref("elena@northwind.io")
const role = ref("maintainer")
const failureAlerts = ref(true)
const weeklySummary = ref(false)
const webhookRetries = ref(true)
const autoTax = ref(true)
const includeReceipts = ref(false)
const spendLimit = ref(65)
const confidence = ref(4)
const releaseDate = ref("2026-12-18")

const copy = computed(() =>
  ru.value
    ? {
        title: "Биллинг и лимиты",
        subtitle: "1 дек – 31 дек 2026 · Продакшен",
        moreActions: "Другие действия",
        exportCsv: "Экспорт CSV",
        createInvoice: "Выставить счёт",
        csvReady: "Экспорт CSV готов",
        synced: "Вебхуки синхронизированы",
        taxQueued: "Налоговый отчёт формируется",
        invoiceSent: "Счёт отправлен для",
        netVolume: "Чистый оборот",
        vsNov: "+9.4% к ноябрю",
        payingAccounts: "Платящие аккаунты",
        accountsDelta: "+31 к ноябрю",
        failedCharges: "Ошибки оплаты",
        failedDelta: "-0.4% к ноябрю",
        apiUptime: "Аптайм API",
        zeroIncidents: "0 инцидентов за 30д",
        dailySettlement: "Ежедневные списания",
        settlementDesc: "Подтверждённые платежи по всем регионам ($k)",
        priorWeek: "+8.2% к прошлой неделе",
        revenueByPlan: "Выручка по тарифам",
        revenueShare: "Доля чистого оборота за месяц",
        activeTiers: "4 активных тарифа",
        inviteTitle: "Пригласить участника",
        inviteDesc: "Выдайте доступ к пространству и роль в биллинге",
        workEmail: "Рабочая почта",
        role: "Роль",
        cancel: "Отмена",
        continue: "Продолжить",
        workspaceAccess: "Доступ к пространству",
        workspaceDesc: "Участники с правами в продакшене",
        seats: "4 места",
        pending: "Ожидает",
        alertsTitle: "Алерты и квота",
        alertsDesc: "Правила уведомлений и лимиты",
        quotaDetails: "О квоте",
        quotaHint:
          "Квота обнуляется 1-го числа каждого месяца в 00:00 UTC. Уведомление приходит один раз при достижении порога.",
        invoiceFailures: "Ошибки списаний",
        invoiceFailuresDesc: "Уведомлять при отклонённом продлении",
        weeklySummary: "Недельная сводка",
        weeklySummaryDesc: "Дайджест каждый понедельник в 09:00",
        webhookRetries: "Повторы вебхуков",
        webhookRetriesDesc: "Экспоненциальная задержка до 24ч",
        autoTax: "Авторасчёт налога",
        pdfReceipts: "PDF-чеки",
        spendThreshold: "Порог алерта расходов",
        apiLatency: "Задержка API",
        latencyDesc: "Медиана и p95 времени ответа (мс)",
        apiQuota: "Квота API",
        releaseConfidence: "Готовность релиза",
        scheduleTitle: "График выплат",
        nextPayout: "Следующая выплата",
        nextPayoutDate: "1 янв 2027",
        sdkTitle: "SDK и мобильный доступ",
        sdkDesc: "Установите пакет или откройте мобильное превью",
        mobilePlayground: "Мобильный playground",
        mobileHint: "Отсканируйте для проверки на смартфоне",
        faqTitle: "Вопросы по биллингу",
        faqDesc: "Перерасчёт мест, повторы вебхуков и лимиты",
        dialogDesc: "Разовый счёт для корпоративного клиента",
        customer: "Клиент",
        amount: "Сумма",
        sendInvoice: "Отправить счёт"
      }
    : {
        title: "Billing & usage",
        subtitle: "Dec 1 – Dec 31, 2026 · Production",
        moreActions: "More billing actions",
        exportCsv: "Export CSV",
        createInvoice: "Create invoice",
        csvReady: "CSV export ready",
        synced: "Webhooks synced",
        taxQueued: "Tax summary queued",
        invoiceSent: "Invoice created for",
        netVolume: "Net volume",
        vsNov: "+9.4% vs November",
        payingAccounts: "Paying accounts",
        accountsDelta: "+31 vs November",
        failedCharges: "Failed charges",
        failedDelta: "-0.4% vs November",
        apiUptime: "API uptime",
        zeroIncidents: "0 incidents in 30d",
        dailySettlement: "Daily settlement",
        settlementDesc: "Cleared charges across all regions ($k)",
        priorWeek: "+8.2% vs prior week",
        revenueByPlan: "Revenue by plan",
        revenueShare: "Share of net monthly volume",
        activeTiers: "4 active tiers",
        inviteTitle: "Invite collaborator",
        inviteDesc: "Grant workspace access and assign billing role",
        workEmail: "Work email",
        role: "Role",
        cancel: "Cancel",
        continue: "Continue",
        workspaceAccess: "Workspace access",
        workspaceDesc: "Members with production permissions",
        seats: "4 seats",
        pending: "Pending",
        alertsTitle: "Alerts & quota",
        alertsDesc: "Delivery rules and monthly usage",
        quotaDetails: "Quota details",
        quotaHint:
          "Quota resets on the 1st of each month at 00:00 UTC. Overage alerts fire once per threshold.",
        invoiceFailures: "Invoice failures",
        invoiceFailuresDesc: "Notify on declined renewals",
        weeklySummary: "Weekly summary",
        weeklySummaryDesc: "Digest every Monday at 09:00",
        webhookRetries: "Webhook retries",
        webhookRetriesDesc: "Exponential backoff up to 24h",
        autoTax: "Auto-calculate tax",
        pdfReceipts: "PDF receipts",
        spendThreshold: "Spend alert threshold",
        apiLatency: "API latency",
        latencyDesc: "Median vs p95 response (ms)",
        apiQuota: "API quota",
        releaseConfidence: "Release confidence",
        scheduleTitle: "Payout schedule",
        nextPayout: "Next payout",
        nextPayoutDate: "Jan 1, 2027",
        sdkTitle: "SDK & mobile access",
        sdkDesc: "Install the package or open the mobile preview",
        mobilePlayground: "Mobile playground",
        mobileHint: "Scan to test touch targets on mobile",
        faqTitle: "Billing FAQ",
        faqDesc: "Proration, webhook retries, and usage caps",
        dialogDesc: "Issue a one-off invoice to a workspace customer",
        customer: "Customer",
        amount: "Amount",
        sendInvoice: "Send invoice"
      }
)

const roleOptions = computed(() =>
  ru.value
    ? [
        { value: "viewer", label: "Наблюдатель · Только чтение" },
        { value: "maintainer", label: "Мейнтейнер · Релизы и биллинг" },
        { value: "owner", label: "Владелец · Полный доступ" }
      ]
    : [
        { value: "viewer", label: "Viewer · Read only" },
        { value: "maintainer", label: "Maintainer · Deploy & billing" },
        { value: "owner", label: "Owner · Full access" }
      ]
)

const billingActions = computed(() =>
  ru.value
    ? [
        { value: "sync", label: "Синхронизировать вебхуки" },
        { value: "download", label: "Скачать налоговый отчёт" },
        { value: "invoice", label: "Новый ручной счёт" }
      ]
    : [
        { value: "sync", label: "Sync Stripe webhooks" },
        { value: "download", label: "Download tax summary" },
        { value: "invoice", label: "New manual invoice" }
      ]
)

const settlementLabels = computed(() =>
  ru.value
    ? ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"]
    : ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
)
const settlementSeries = computed(() => [
  {
    key: "volume",
    label: ru.value ? "Списания" : "Settlement",
    color: "primary" as const,
    data: [11.4, 15.8, 13.2, 18.9, 16.4, 21.6, 17.9]
  }
])

const latencySeries = [
  { key: "p50", label: "p50", color: "secondary" as const, data: [22, 25, 21, 24, 19, 22, 18] },
  { key: "p95", label: "p95", color: "primary" as const, data: [58, 64, 52, 61, 49, 56, 46] }
]

const planBreakdown = computed(() =>
  ru.value
    ? [
        { name: "Командный (год)", share: 48, amount: "$40,420", lead: true },
        { name: "Командный (мес)", share: 27, amount: "$22,740", lead: false },
        { name: "Корпоративный", share: 17, amount: "$14,315", lead: false },
        { name: "Сверх лимита", share: 8, amount: "$6,735", lead: false }
      ]
    : [
        { name: "Team Annual", share: 48, amount: "$40,420", lead: true },
        { name: "Team Monthly", share: 27, amount: "$22,740", lead: false },
        { name: "Enterprise", share: 17, amount: "$14,315", lead: false },
        { name: "Usage overage", share: 8, amount: "$6,735", lead: false }
      ]
)

const collaborators = computed(() =>
  ru.value
    ? [
        {
          name: "Елена Ростова",
          role: "Владелец биллинга",
          initials: "ЕР",
          seen: "2м назад",
          pending: false
        },
        {
          name: "Маркус Чен",
          role: "Платформенный инженер",
          initials: "МЧ",
          seen: "18м назад",
          pending: false
        },
        {
          name: "Томаш Ковальский",
          role: "Релиз-менеджер",
          initials: "ТК",
          seen: "1ч назад",
          pending: false
        },
        {
          name: "Клэр Моро",
          role: "Продуктовый аналитик",
          initials: "КМ",
          seen: "Приглашена",
          pending: true
        }
      ]
    : [
        {
          name: "Elena Rostova",
          role: "Billing owner",
          initials: "ER",
          seen: "2m ago",
          pending: false
        },
        {
          name: "Marcus Chen",
          role: "Platform engineer",
          initials: "MC",
          seen: "18m ago",
          pending: false
        },
        {
          name: "Tomasz Kowalski",
          role: "Release manager",
          initials: "TK",
          seen: "1h ago",
          pending: false
        },
        {
          name: "Claire Moreau",
          role: "Product analyst",
          initials: "CM",
          seen: "Invite sent",
          pending: true
        }
      ]
)

const billingFaqs = computed(() =>
  ru.value
    ? [
        {
          value: "proration",
          label: "Как пересчитывается стоимость при добавлении мест?",
          content:
            "Новые места оплачиваются пропорционально оставшимся дням расчётного периода. При удалении мест остаток зачисляется на следующий счёт."
        },
        {
          value: "webhooks",
          label: "Что происходит при таймауте нашего вебхука?",
          content:
            "Неудачные доставки повторяются с экспоненциальной задержкой до 24 часов, после чего отправляется алерт."
        },
        {
          value: "limits",
          label: "Можно ли поставить жёсткий лимит на перерасход API?",
          content:
            "Да. Задайте порог уведомлений выше, чтобы получать алерты или автоматически останавливать вызовы при 100%."
        }
      ]
    : [
        {
          value: "proration",
          label: "How are mid-cycle seat changes prorated?",
          content:
            "Added seats are billed immediately for the remaining days of the current cycle. Removed seats generate credit on the next invoice."
        },
        {
          value: "webhooks",
          label: "What happens if our webhook endpoint times out?",
          content:
            "Failed deliveries retry with exponential backoff for up to 24 hours before triggering an invoice failure alert."
        },
        {
          value: "limits",
          label: "Can we set hard caps on API overage?",
          content:
            "Yes. Configure the spend alert threshold above to receive notifications or pause metered calls at 100%."
        }
      ]
)

const handleBillingAction = (value: string) => {
  if (value === "invoice") {
    invoiceDialogOpen.value = true
    return
  }
  toast.success(value === "sync" ? copy.value.synced : copy.value.taxQueued, { variant: "surface" })
}

const handleCreateInvoice = () => {
  invoiceDialogOpen.value = false
  toast.success(`${copy.value.invoiceSent} ${invoiceCustomer.value}`, { variant: "surface" })
  void confettiRef.value?.fire()
}
</script>

<template>
  <div class="mx-auto max-w-6xl space-y-6 p-6">
    <div class="flex flex-wrap items-center justify-between gap-4">
      <div class="space-y-1">
        <h1 class="text-h3 text-fg-900 font-medium">{{ copy.title }}</h1>
        <p class="text-fg-500 font-mono text-xs tabular-nums">{{ copy.subtitle }}</p>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <tact-pill-group
          v-model="period"
          :options="periodOptions"
          variant="soft"
        />
        <tact-dropdown
          trigger-as-child
          align="end"
          :items="billingActions"
          @select="handleBillingAction"
        >
          <template #trigger>
            <tact-button
              data-inspect-component="Button"
              variant="ghost"
              color="neutral"
              size="sm"
              :icon="Ellipsis"
              :title="copy.moreActions"
              :aria-label="copy.moreActions"
            />
          </template>
        </tact-dropdown>
        <tact-button
          data-inspect-component="Button"
          variant="outline"
          color="neutral"
          size="sm"
          @click="() => toast.info(copy.csvReady, { variant: 'surface' })"
        >
          {{ copy.exportCsv }}
        </tact-button>
        <tact-button
          data-inspect-component="Button"
          size="sm"
          @click="invoiceDialogOpen = true"
        >
          {{ copy.createInvoice }}
        </tact-button>
      </div>
    </div>

    <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <tact-metric-card
        data-inspect-component="Card"
        :label="copy.netVolume"
        :value="netVolume"
        :detail="copy.vsNov"
      >
        <template #value>
          <tact-motion-counter
            :value="netVolume"
            prefix="$"
            :duration="0.45"
          />
        </template>
      </tact-metric-card>
      <tact-metric-card
        data-inspect-component="Card"
        :label="copy.payingAccounts"
        :value="payingAccounts"
        :detail="copy.accountsDelta"
      >
        <template #value>
          <tact-motion-counter
            :value="payingAccounts"
            :duration="0.45"
          />
        </template>
      </tact-metric-card>
      <tact-metric-card
        data-inspect-component="Card"
        :label="copy.failedCharges"
        value="1.2%"
        :detail="copy.failedDelta"
      />
      <tact-metric-card
        data-inspect-component="Card"
        :label="copy.apiUptime"
        value="99.98%"
        :detail="copy.zeroIncidents"
      />
    </div>

    <div class="grid gap-4 lg:grid-cols-12">
      <tact-card
        data-inspect-component="Card"
        class="space-y-4 lg:col-span-8"
      >
        <div class="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 class="text-h5 text-fg-900 font-medium">{{ copy.dailySettlement }}</h2>
            <p class="text-fg-500 text-xs">{{ copy.settlementDesc }}</p>
          </div>
          <div class="flex items-baseline gap-2 font-mono text-xs tabular-nums">
            <span class="text-fg-900 font-medium">$115.2k</span>
            <span class="text-success-ink">{{ copy.priorWeek }}</span>
          </div>
        </div>
        <tact-bar-chart
          data-inspect-component="BarChart"
          :labels="settlementLabels"
          :series="settlementSeries"
          height="240px"
          show-y-axis
          :aria-label="copy.dailySettlement"
        />
      </tact-card>

      <tact-card
        data-inspect-component="Card"
        class="flex flex-col justify-between gap-4 lg:col-span-4"
      >
        <div>
          <h2 class="text-h5 text-fg-900 font-medium">{{ copy.revenueByPlan }}</h2>
          <p class="text-fg-500 text-xs">{{ copy.revenueShare }}</p>
        </div>
        <div class="space-y-4">
          <div
            v-for="item in planBreakdown"
            :key="item.name"
            class="space-y-1.5"
          >
            <div class="flex items-baseline justify-between gap-2 text-xs">
              <span class="text-fg-900 font-medium">{{ item.name }}</span>
              <span class="text-fg-500 font-mono tabular-nums">
                {{ item.amount }} · {{ item.share }}%
              </span>
            </div>
            <div class="bg-surface-200 h-1.5 w-full overflow-hidden rounded-full">
              <div
                class="h-full rounded-full"
                :class="item.lead ? 'bg-primary' : 'bg-fg-500/45'"
                :style="{ width: `${item.share}%` }"
              />
            </div>
          </div>
        </div>
        <div class="border-border-200 flex items-center justify-between border-t pt-3 text-xs">
          <span class="text-fg-500">{{ copy.activeTiers }}</span>
          <span class="text-fg-700 font-mono tabular-nums">$84,210</span>
        </div>
      </tact-card>
    </div>

    <div class="grid gap-4 lg:grid-cols-12">
      <tact-card
        data-inspect-component="Card"
        class="flex flex-col justify-between space-y-4 lg:col-span-5"
      >
        <div class="space-y-4">
          <div>
            <h2 class="text-h5 text-fg-900 font-medium">{{ copy.inviteTitle }}</h2>
            <p class="text-fg-500 mt-1 text-xs">{{ copy.inviteDesc }}</p>
          </div>
          <tact-input
            v-model="email"
            data-inspect-component="Input"
            :label="copy.workEmail"
            placeholder="name@company.com"
          />
          <tact-select
            v-model="role"
            data-inspect-component="Select"
            width="w-full"
            :label="copy.role"
            :options="roleOptions"
          />
        </div>
        <div class="flex justify-end gap-2 pt-2">
          <tact-button
            data-inspect-component="Button"
            variant="outline"
            color="neutral"
          >
            {{ copy.cancel }}
          </tact-button>
          <tact-button data-inspect-component="Button">{{ copy.continue }}</tact-button>
        </div>
      </tact-card>

      <tact-card
        data-inspect-component="Card"
        class="space-y-4 lg:col-span-7"
      >
        <div class="flex items-baseline justify-between gap-2">
          <div>
            <h2 class="text-h5 text-fg-900 font-medium">{{ copy.workspaceAccess }}</h2>
            <p class="text-fg-500 text-xs">{{ copy.workspaceDesc }}</p>
          </div>
          <span class="text-fg-500 font-mono text-xs tabular-nums">{{ copy.seats }}</span>
        </div>
        <div class="divide-border-100 divide-y">
          <div
            v-for="member in collaborators"
            :key="member.name"
            class="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0"
          >
            <div class="flex min-w-0 items-center gap-3">
              <tact-avatar
                data-inspect-component="Avatar"
                compact
                action-mode="none"
                size-class="size-8"
              >
                <template #fallback>{{ member.initials }}</template>
              </tact-avatar>
              <div class="min-w-0">
                <p class="text-body-sm text-fg-900 truncate font-medium">{{ member.name }}</p>
                <p class="text-fg-500 truncate text-xs">{{ member.role }}</p>
              </div>
            </div>
            <div class="flex shrink-0 items-center gap-2">
              <tact-status-badge
                v-if="member.pending"
                data-inspect-component="StatusBadge"
                size="xxs"
                variant="soft"
                color="warning"
                :label="copy.pending"
              />
              <span
                v-else
                class="text-fg-500 font-mono text-xs tabular-nums"
              >
                {{ member.seen }}
              </span>
            </div>
          </div>
        </div>
      </tact-card>
    </div>

    <div class="grid items-stretch gap-4 lg:grid-cols-12">
      <tact-card
        data-inspect-component="Card"
        class="flex flex-col justify-between gap-4 lg:col-span-4"
      >
        <div class="space-y-4">
          <div class="flex items-start justify-between gap-2">
            <div>
              <h2 class="text-h5 text-fg-900 font-medium">{{ copy.alertsTitle }}</h2>
              <p class="text-fg-500 text-xs">{{ copy.alertsDesc }}</p>
            </div>
            <tact-popover align="end">
              <template #trigger>
                <tact-button
                  data-inspect-component="Button"
                  size="xs"
                  variant="ghost"
                  color="neutral"
                  :icon="Info"
                  :aria-label="copy.quotaDetails"
                />
              </template>
              <p class="text-fg-700 max-w-56 p-2 text-xs leading-relaxed">
                {{ copy.quotaHint }}
              </p>
            </tact-popover>
          </div>
          <div class="space-y-3">
            <div class="flex items-center justify-between gap-3">
              <div>
                <p class="text-body-sm text-fg-900 font-medium">{{ copy.invoiceFailures }}</p>
                <p class="text-fg-500 text-xs">{{ copy.invoiceFailuresDesc }}</p>
              </div>
              <tact-switch
                v-model="failureAlerts"
                data-inspect-component="Switch"
                :aria-label="copy.invoiceFailures"
              />
            </div>
            <div class="flex items-center justify-between gap-3">
              <div>
                <p class="text-body-sm text-fg-900 font-medium">{{ copy.weeklySummary }}</p>
                <p class="text-fg-500 text-xs">{{ copy.weeklySummaryDesc }}</p>
              </div>
              <tact-switch
                v-model="weeklySummary"
                data-inspect-component="Switch"
                :aria-label="copy.weeklySummary"
              />
            </div>
            <div class="flex items-center justify-between gap-3">
              <div>
                <p class="text-body-sm text-fg-900 font-medium">{{ copy.webhookRetries }}</p>
                <p class="text-fg-500 text-xs">{{ copy.webhookRetriesDesc }}</p>
              </div>
              <tact-switch
                v-model="webhookRetries"
                data-inspect-component="Switch"
                :aria-label="copy.webhookRetries"
              />
            </div>
          </div>
        </div>
        <div class="space-y-4">
          <div class="border-border-200 flex flex-wrap gap-x-5 gap-y-2 border-t pt-3">
            <tact-checkbox
              v-model="autoTax"
              :label="copy.autoTax"
            />
            <tact-checkbox
              v-model="includeReceipts"
              :label="copy.pdfReceipts"
            />
          </div>
          <div class="border-border-200 space-y-1.5 border-t pt-3">
            <div class="flex items-baseline justify-between text-xs">
              <span class="text-fg-700 font-medium">{{ copy.spendThreshold }}</span>
              <span class="text-fg-500 font-mono tabular-nums">{{ spendLimit }}%</span>
            </div>
            <tact-range
              v-model="spendLimit"
              data-inspect-component="Range"
              mode="single"
              :min="10"
              :max="100"
              :step="1"
              :label="copy.spendThreshold"
            />
          </div>
        </div>
      </tact-card>

      <tact-card
        data-inspect-component="Card"
        class="flex flex-col justify-between gap-4 lg:col-span-4"
      >
        <div class="space-y-4">
          <div class="flex items-baseline justify-between gap-2">
            <div>
              <h2 class="text-h5 text-fg-900 font-medium">{{ copy.apiLatency }}</h2>
              <p class="text-fg-500 text-xs">{{ copy.latencyDesc }}</p>
            </div>
            <span class="text-fg-500 font-mono text-xs tabular-nums">22 / 54 ms</span>
          </div>
          <tact-line-chart
            data-inspect-component="LineChart"
            :labels="settlementLabels"
            :series="latencySeries"
            height="196px"
            show-dots
            show-legend
            :aria-label="copy.apiLatency"
          />
        </div>
        <div class="border-border-200 space-y-3 border-t pt-3">
          <div class="space-y-2">
            <div class="flex items-baseline justify-between text-xs">
              <span class="text-fg-700 font-medium">{{ copy.apiQuota }}</span>
              <span class="text-fg-500 font-mono tabular-nums">780k / 1M</span>
            </div>
            <tact-progress-bar
              data-inspect-component="ProgressBar"
              :value="78"
              :max="100"
              :label="copy.apiQuota"
            />
          </div>
          <div class="flex items-center justify-between pt-1">
            <span class="text-fg-500 text-xs">{{ copy.releaseConfidence }}</span>
            <tact-rating
              v-model="confidence"
              data-inspect-component="Rating"
              :label="copy.releaseConfidence"
            />
          </div>
        </div>
      </tact-card>

      <tact-card
        data-inspect-component="Card"
        class="flex flex-col justify-between gap-3 lg:col-span-4"
      >
        <tact-calendar
          v-model="releaseDate"
          data-inspect-component="Calendar"
          class="w-full border-0 bg-transparent p-0 shadow-none"
        />
        <div class="border-border-200 flex items-center justify-between border-t pt-3 text-xs">
          <span class="text-fg-500">{{ copy.nextPayout }}</span>
          <span class="text-fg-900 font-mono font-medium tabular-nums">
            {{ copy.nextPayoutDate }}
          </span>
        </div>
      </tact-card>
    </div>

    <div class="grid items-stretch gap-4 lg:grid-cols-12">
      <tact-card
        data-inspect-component="Card"
        class="flex flex-col justify-between gap-4 lg:col-span-5"
      >
        <div class="space-y-4">
          <div>
            <h2 class="text-h5 text-fg-900 font-medium">{{ copy.sdkTitle }}</h2>
            <p class="text-fg-500 text-xs">{{ copy.sdkDesc }}</p>
          </div>
          <tact-terminal-block package-name="tact-ui" />
        </div>
        <div class="border-border-200 flex items-center gap-4 border-t pt-4">
          <tact-qr-code
            value="https://github.com/davidaganov/tact-ui"
            :size="76"
            :quiet-zone="2"
          />
          <div class="space-y-0.5 text-xs">
            <p class="text-fg-900 font-medium">{{ copy.mobilePlayground }}</p>
            <p class="text-fg-500">{{ copy.mobileHint }}</p>
          </div>
        </div>
      </tact-card>

      <tact-card
        data-inspect-component="Card"
        class="space-y-4 lg:col-span-7"
      >
        <div>
          <h2 class="text-h5 text-fg-900 font-medium">{{ copy.faqTitle }}</h2>
          <p class="text-fg-500 text-xs">{{ copy.faqDesc }}</p>
        </div>
        <tact-accordion
          data-inspect-component="Accordion"
          :items="billingFaqs"
          model-value="proration"
        />
      </tact-card>
    </div>

    <tact-dialog
      v-model="invoiceDialogOpen"
      :sr-title="copy.createInvoice"
      max-width="max-w-sm"
    >
      <div class="space-y-4">
        <div class="space-y-1">
          <h2 class="text-h4 text-fg-900 font-medium">{{ copy.createInvoice }}</h2>
          <p class="text-fg-500 text-xs">{{ copy.dialogDesc }}</p>
        </div>
        <tact-input
          v-model="invoiceCustomer"
          :label="copy.customer"
        />
        <tact-input
          v-model="invoiceAmount"
          :label="copy.amount"
        />
        <div class="flex justify-end gap-2 pt-2">
          <tact-button
            variant="outline"
            color="neutral"
            @click="invoiceDialogOpen = false"
          >
            {{ copy.cancel }}
          </tact-button>
          <tact-button @click="handleCreateInvoice">{{ copy.sendInvoice }}</tact-button>
        </div>
      </div>
    </tact-dialog>
    <tact-toast-container />
    <tact-confetti
      ref="confettiRef"
      :count="45"
      :spread="60"
      :duration="1800"
    />
  </div>
</template>
