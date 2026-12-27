<script setup lang="ts">
import { computed, ref } from "vue"
import { Archive, Inbox, Reply, Send, Star, Trash2 } from "@lucide/vue"
import {
  TactAvatar,
  TactButton,
  TactCard,
  TactIcon,
  TactSearchField,
  TactStatusBadge,
  TactTextarea
} from "../../../../src"

const activeFolder = ref("inbox")
const query = ref("")
const activeId = ref("m1")
const reply = ref("")

const folders = [
  { id: "inbox", label: "Inbox", count: 3, icon: Inbox },
  { id: "starred", label: "Starred", count: 1, icon: Star },
  { id: "sent", label: "Sent", count: 0, icon: Send },
  { id: "archive", label: "Archive", count: 0, icon: Archive }
]

const messages = [
  {
    id: "m1",
    from: "Maya Lin",
    initials: "ML",
    subject: "Theme Studio contrast audit results",
    time: "10:24",
    tag: "Design",
    unread: true,
    body: "All 14 WCAG 2.2 AA contrast pairs passed in both light and dark modes. Ready to publish the updated preset tokens."
  },
  {
    id: "m2",
    from: "Leo Park",
    initials: "LP",
    subject: "Nuxt 4 lazy chunk verification",
    time: "09:12",
    tag: "Engineering",
    unread: true,
    body: "Verified per-component lazy imports and the SSR toast plugin on Nuxt 4.7 with Reka UI 2.10.0."
  },
  {
    id: "m3",
    from: "Nora Berg",
    initials: "NB",
    subject: "Q1 roadmap review",
    time: "Yesterday",
    tag: "Product",
    unread: false,
    body: "Sharing the updated schedule for our next design-system milestone and accessibility audit."
  }
]

const filtered = computed(() => {
  const q = query.value.trim().toLowerCase()
  return messages.filter(
    (m) => !q || m.subject.toLowerCase().includes(q) || m.from.toLowerCase().includes(q)
  )
})

const selected = computed(() => messages.find((m) => m.id === activeId.value) ?? messages[0]!)
</script>

<template>
  <div class="mx-auto max-w-5xl p-6">
    <tact-card
      data-inspect-component="Card"
      :padding="false"
      class="grid overflow-hidden md:grid-cols-[180px_280px_minmax(0,1fr)]"
    >
      <aside class="border-border-200 space-y-1 border-b p-3 md:border-r md:border-b-0">
        <tact-button
          data-inspect-component="Button"
          v-for="folder in folders"
          :key="folder.id"
          size="sm"
          class="w-full justify-between font-normal"
          :color="activeFolder === folder.id ? 'primary' : 'neutral'"
          :variant="activeFolder === folder.id ? 'soft' : 'ghost'"
          @click="activeFolder = folder.id"
        >
          <span class="flex items-center gap-2">
            <tact-icon
              :icon="folder.icon"
              :size="15"
            />
            <span>{{ folder.label }}</span>
          </span>
          <span
            v-if="folder.count"
            class="text-fg-500 font-mono text-xs tabular-nums"
          >
            {{ folder.count }}
          </span>
        </tact-button>
      </aside>

      <div class="border-border-200 flex flex-col border-b md:border-r md:border-b-0">
        <div class="border-border-200 border-b p-2.5">
          <tact-search-field
            data-inspect-component="SearchField"
            v-model="query"
            size="sm"
            placeholder="Search mail..."
          />
        </div>
        <div class="divide-border-100 divide-y">
          <button
            v-for="msg in filtered"
            :key="msg.id"
            type="button"
            class="hover:bg-surface-100/70 flex w-full cursor-pointer flex-col gap-1 p-3 text-start transition-colors"
            :class="msg.id === selected.id ? 'bg-surface-100' : ''"
            @click="activeId = msg.id"
          >
            <div class="flex items-center justify-between gap-2">
              <span class="flex min-w-0 items-center gap-1.5">
                <span
                  v-if="msg.unread"
                  class="bg-primary size-1.5 shrink-0 rounded-full"
                  aria-hidden="true"
                />
                <span class="text-fg-900 truncate text-xs font-semibold">{{ msg.from }}</span>
              </span>
              <span class="text-fg-500 shrink-0 font-mono text-[11px] tabular-nums">
                {{ msg.time }}
              </span>
            </div>
            <p class="text-fg-700 truncate text-xs font-medium">{{ msg.subject }}</p>
            <p class="text-fg-500 line-clamp-2 text-[11px]">{{ msg.body }}</p>
          </button>
        </div>
      </div>

      <div class="flex flex-col justify-between p-4">
        <div class="space-y-4">
          <div class="border-border-200 flex items-start justify-between gap-3 border-b pb-3">
            <div class="flex items-center gap-3">
              <tact-avatar
                data-inspect-component="Avatar"
                compact
                action-mode="none"
                size-class="size-9"
              >
                <template #fallback>{{ selected.initials }}</template>
              </tact-avatar>
              <div>
                <h2 class="text-body-md text-fg-900 font-semibold">{{ selected.subject }}</h2>
                <p class="text-fg-500 text-xs">{{ selected.from }} · {{ selected.time }}</p>
              </div>
            </div>
            <div class="flex items-center gap-1">
              <tact-status-badge
                data-inspect-component="StatusBadge"
                size="xxs"
                variant="soft"
                color="primary"
                :label="selected.tag"
              />
              <tact-button
                data-inspect-component="Button"
                size="xs"
                color="neutral"
                variant="ghost"
                :icon="Archive"
                aria-label="Archive message"
              />
              <tact-button
                data-inspect-component="Button"
                size="xs"
                color="neutral"
                variant="ghost"
                :icon="Reply"
                aria-label="Reply"
              />
              <tact-button
                data-inspect-component="Button"
                size="xs"
                color="neutral"
                variant="ghost"
                :icon="Trash2"
                aria-label="Delete message"
              />
            </div>
          </div>

          <p class="text-body-sm text-fg-700 leading-relaxed">{{ selected.body }}</p>
        </div>

        <div class="border-border-200 mt-6 space-y-2 border-t pt-3">
          <tact-textarea
            data-inspect-component="Textarea"
            v-model="reply"
            label="Reply"
            label-position="hidden"
            :rows="3"
            placeholder="Write a reply..."
          />
          <div class="flex justify-end">
            <tact-button
              data-inspect-component="Button"
              size="sm"
            >
              Send reply
            </tact-button>
          </div>
        </div>
      </div>
    </tact-card>
  </div>
</template>
