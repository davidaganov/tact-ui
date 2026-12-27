<script setup lang="ts">
import { ref } from "vue"
import { CheckCircle2, Gauge, Layers, Palette, ShieldCheck, Sparkles, Zap } from "@lucide/vue"
import {
  TactAccordion,
  TactAvatar,
  TactButton,
  TactCard,
  TactHeroSection,
  TactInput,
  TactPricingCard,
  TactStatusBadge
} from "../../../../src"
import { TactAreaChart } from "../../../../src/charts"

const newsletterEmail = ref("")

const heroLabels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
const heroSeries = [
  { key: "ui", label: "Throughput", color: "primary" as const, data: [28, 52, 34, 68, 58, 84, 76] },
  { key: "a11y", label: "Score", color: "secondary" as const, data: [18, 30, 22, 42, 38, 54, 48] }
]

const logos = ["Nuxt", "Vite", "Tailwind v4", "Reka UI", "TypeScript", "ECharts"]

const benefits = [
  {
    icon: Palette,
    title: "OKLCH Color Engine",
    description:
      "Automatic 11-step perceptual ramps with dark-mode contrast lifting out of the box."
  },
  {
    icon: ShieldCheck,
    title: "WCAG 2.2 AA Verified",
    description: "Live theme audit checks every solid, soft, muted, and outline surface pair."
  },
  {
    icon: Zap,
    title: "Zero-Bloat Tree Shaking",
    description: "Pure ESM with per-component chunks. Core entry is only 2.75 kB Brotli."
  },
  {
    icon: Layers,
    title: "158 Accessible Primitives",
    description: "From buttons and dialogs to trees, splitters, calendars, and virtualized selects."
  },
  {
    icon: Gauge,
    title: "Real-Time Theme Studio",
    description: "Preview presets, tune radii and density, inspect tokens, and export clean CSS."
  },
  {
    icon: Sparkles,
    title: "Optional ECharts Module",
    description: "Import smooth spline area, bar, line, and donut charts only where needed."
  }
]

const testimonials = [
  {
    quote:
      "Switched our admin dashboard to TactUI in a single sprint. Every theme preset passes WCAG AA out of the box.",
    author: "Maya Lin",
    role: "Design Lead",
    initials: "ML"
  },
  {
    quote:
      "The OKLCH token engine plus optional ECharts entry gave us a cohesive look without bloating landing pages.",
    author: "Leo Park",
    role: "Frontend Architect",
    initials: "LP"
  },
  {
    quote:
      "Exporting clean CSS variables from Theme Studio cut our design-to-code handoff time in half.",
    author: "Nora Berg",
    role: "Product Engineer",
    initials: "NB"
  }
]

const metrics = [
  { value: "158", label: "Accessible components" },
  { value: "17", label: "Built-in themes" },
  { value: "100/100", label: "Design audit score" },
  { value: "2.75 kB", label: "Entry bundle (Brotli)" }
]

const faqs = [
  {
    value: "tokens",
    label: "How do OKLCH tokens work across light and dark modes?",
    content:
      "Every semantic color generates an 11-step perceptual ramp with automatic dark-mode contrast lifting."
  },
  {
    value: "charts",
    label: "Do I have to install ECharts if I don't use charts?",
    content:
      "No. ECharts is an optional peer dependency exposed only via tact-ui/charts, so core apps pay zero bytes."
  },
  {
    value: "nuxt",
    label: "Does it support Nuxt 3 and Nuxt 4 SSR?",
    content:
      "Yes. The tact-ui/nuxt module registers per-component lazy chunks and an SSR-safe toast store."
  }
]
</script>

<template>
  <div class="flex flex-col">
    <header
      data-inspect-component="TopNav"
      class="border-border-200 bg-surface/90 border-b backdrop-blur-md"
    >
      <div class="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-6">
        <div class="flex items-center gap-6">
          <span class="text-fg-900 flex items-center gap-2 text-sm font-semibold">
            <span
              class="bg-primary text-(--ui-primary-on) inline-flex size-6 items-center justify-center rounded-md text-xs font-bold"
            >
              T
            </span>
            TactUI
          </span>
          <nav class="hidden items-center gap-5 text-xs font-medium text-fg-500 sm:flex">
            <span class="hover:text-fg-900 cursor-pointer">Features</span>
            <span class="hover:text-fg-900 cursor-pointer">Pricing</span>
            <span class="hover:text-fg-900 cursor-pointer">Testimonials</span>
            <span class="hover:text-fg-900 cursor-pointer">FAQ</span>
          </nav>
        </div>
        <div class="flex items-center gap-2">
          <tact-button
            data-inspect-component="Button"
            size="xs"
            variant="ghost"
            color="neutral"
          >
            Sign in
          </tact-button>
          <tact-button
            data-inspect-component="Button"
            size="xs"
          >
            Get started
          </tact-button>
        </div>
      </div>
    </header>

    <div class="mx-auto w-full max-w-6xl space-y-16 px-6 py-10">
      <tact-hero-section
        data-inspect-component="HeroSection"
        title="Ship cohesive interfaces without wrestling CSS"
        description="158 accessible Vue 3 components backed by a verified OKLCH theme engine, 4px baseline rhythm, and zero-config Nuxt support."
        class="px-0 py-4"
      >
        <template #eyebrow>
          <tact-status-badge
            data-inspect-component="StatusBadge"
            size="xs"
            variant="soft"
            color="primary"
            label="TactUI Design System · v1.1"
          />
        </template>
        <tact-button data-inspect-component="Button">Get started</tact-button>
        <tact-button
          data-inspect-component="Button"
          variant="outline"
          color="neutral"
        >
          Explore components
        </tact-button>
        <template #media>
          <tact-card
            data-inspect-component="Card"
            class="space-y-3"
          >
            <div class="flex items-center justify-between">
              <div>
                <p class="text-fg-900 text-xs font-semibold">Live Theme Preview</p>
                <p class="text-fg-500 text-[11px]">Auto-synced ECharts gradients</p>
              </div>
              <tact-status-badge
                data-inspect-component="StatusBadge"
                size="xxs"
                color="success"
                variant="soft"
                label="AA Pass"
              />
            </div>
            <tact-area-chart
              data-inspect-component="AreaChart"
              :labels="heroLabels"
              :series="heroSeries"
              height="180px"
              aria-label="Hero throughput chart"
            />
          </tact-card>
        </template>
      </tact-hero-section>

      <div
        class="border-border-200 flex flex-wrap items-center justify-between gap-4 border-y py-6"
      >
        <span class="text-fg-500 text-xs font-medium">Built for modern stacks</span>
        <div class="flex flex-wrap items-center gap-6">
          <span
            v-for="logo in logos"
            :key="logo"
            class="text-fg-500 text-sm font-semibold tracking-tight"
          >
            {{ logo }}
          </span>
        </div>
      </div>

      <section class="space-y-6">
        <div class="max-w-xl space-y-1.5">
          <p class="text-primary text-xs font-semibold">Why TactUI</p>
          <h2 class="text-h2 text-fg-900 font-semibold">Everything a design system needs</h2>
          <p class="text-body-sm text-fg-500">
            Thoughtful defaults, strict accessibility contracts, and zero lock-in.
          </p>
        </div>
        <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <tact-card
            data-inspect-component="Card"
            v-for="item in benefits"
            :key="item.title"
            class="space-y-2.5"
          >
            <div
              class="bg-primary-50 text-primary inline-flex size-9 items-center justify-center rounded-(--ui-radius-md)"
            >
              <component
                :is="item.icon"
                class="size-4"
                aria-hidden="true"
              />
            </div>
            <h3 class="text-body-md text-fg-900 font-semibold">{{ item.title }}</h3>
            <p class="text-body-sm text-fg-500 leading-relaxed">{{ item.description }}</p>
          </tact-card>
        </div>
      </section>

      <section class="space-y-6">
        <div class="max-w-xl space-y-1.5">
          <p class="text-primary text-xs font-semibold">Testimonials</p>
          <h2 class="text-h2 text-fg-900 font-semibold">Loved by product teams</h2>
        </div>
        <div class="grid gap-4 md:grid-cols-3">
          <tact-card
            data-inspect-component="Card"
            v-for="item in testimonials"
            :key="item.author"
            class="flex flex-col justify-between gap-5"
          >
            <p class="text-body-sm text-fg-700 leading-relaxed">"{{ item.quote }}"</p>
            <div class="flex items-center gap-3">
              <tact-avatar
                data-inspect-component="Avatar"
                compact
                action-mode="none"
                size-class="size-8"
              >
                <template #fallback>{{ item.initials }}</template>
              </tact-avatar>
              <div>
                <p class="text-body-sm text-fg-900 font-semibold">{{ item.author }}</p>
                <p class="text-fg-500 text-xs">{{ item.role }}</p>
              </div>
            </div>
          </tact-card>
        </div>
      </section>

      <div class="grid grid-cols-2 gap-4 md:grid-cols-4">
        <tact-card
          data-inspect-component="Card"
          v-for="item in metrics"
          :key="item.label"
          class="text-center"
        >
          <p class="text-h2 text-fg-900 font-semibold tabular-nums">{{ item.value }}</p>
          <p class="text-fg-500 mt-1 text-xs">{{ item.label }}</p>
        </tact-card>
      </div>

      <section class="space-y-6">
        <div class="mx-auto max-w-xl space-y-1.5 text-center">
          <p class="text-primary text-xs font-semibold">Pricing</p>
          <h2 class="text-h2 text-fg-900 font-semibold">Simple, predictable plans</h2>
        </div>
        <div class="grid gap-4 md:grid-cols-3">
          <tact-pricing-card
            data-inspect-component="PricingCard"
            title="Starter"
            price="$0"
            :features="['All 158 components', '17 built-in themes', 'WCAG 2.2 AA audit']"
          >
            <template #suffix>
              <span class="text-body-sm text-fg-500 font-normal">/ month</span>
            </template>
            <tact-button
              data-inspect-component="Button"
              variant="outline"
              color="neutral"
              class="w-full"
            >
              Start free
            </tact-button>
          </tact-pricing-card>
          <tact-pricing-card
            data-inspect-component="PricingCard"
            title="Team"
            price="$29"
            :features="[
              'Everything in Starter',
              'Custom brand presets',
              'Nuxt & Vite auto-import',
              'Priority support'
            ]"
          >
            <template #suffix>
              <span class="text-body-sm text-fg-500 font-normal">/ month</span>
            </template>
            <tact-button
              data-inspect-component="Button"
              class="w-full"
            >
              Start trial
            </tact-button>
          </tact-pricing-card>
          <tact-pricing-card
            data-inspect-component="PricingCard"
            title="Enterprise"
            price="Custom"
            :features="['Custom audit rules', 'Private token registry', 'SLA & onboarding']"
          >
            <tact-button
              data-inspect-component="Button"
              variant="outline"
              color="neutral"
              class="w-full"
            >
              Contact sales
            </tact-button>
          </tact-pricing-card>
        </div>
      </section>

      <section class="mx-auto max-w-2xl space-y-3">
        <div class="space-y-1 text-center">
          <p class="text-primary text-xs font-semibold">FAQ</p>
          <h2 class="text-h3 text-fg-900 font-semibold">Frequently asked questions</h2>
        </div>
        <tact-accordion
          data-inspect-component="Accordion"
          :items="faqs"
          model-value="tokens"
        />
      </section>

      <tact-card
        data-inspect-component="Card"
        class="bg-surface-50 flex flex-col items-center gap-4 p-8 text-center"
      >
        <div class="max-w-lg space-y-1.5">
          <h2 class="text-h3 text-fg-900 font-semibold">Stay in the loop</h2>
          <p class="text-body-sm text-fg-500">
            Get release notes, new presets, and accessibility deep dives once a month.
          </p>
        </div>
        <form
          class="flex w-full max-w-sm flex-wrap items-center gap-2 sm:flex-nowrap"
          @submit.prevent
        >
          <tact-input
            data-inspect-component="Input"
            v-model="newsletterEmail"
            size="sm"
            placeholder="you@company.com"
            label="Email address"
            label-position="hidden"
            class="min-w-0 flex-1"
          />
          <tact-button
            data-inspect-component="Button"
            size="sm"
            type="submit"
          >
            Subscribe
          </tact-button>
        </form>
        <p class="text-fg-500 flex items-center gap-1.5 text-xs">
          <check-circle-2 class="text-success size-3.5" />
          No spam. Unsubscribe anytime.
        </p>
      </tact-card>
    </div>

    <footer class="border-border-200 bg-surface border-t">
      <div
        class="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-8 text-xs text-fg-500"
      >
        <span class="text-fg-900 font-semibold">TactUI</span>
        <div class="flex flex-wrap items-center gap-5">
          <span>Components</span>
          <span>Themes</span>
          <span>Charts</span>
          <span>GitHub</span>
        </div>
        <span>© 2026 TactUI</span>
      </div>
    </footer>
  </div>
</template>
