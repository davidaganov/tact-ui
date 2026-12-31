<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from "vue"
import { MapPin } from "@lucide/vue"
import TactSearchField from "../components/base/filter/TactSearchField.vue"
import { useAddonConfig } from "../composables/useAddonConfig"
import translations from "./messages.json"
import type { MapLocationResult } from "./types"

const emit = defineEmits<{
  select: [location: MapLocationResult]
}>()

const { messages } = useAddonConfig("maps", translations)
const mapText = computed(() => messages.value.maps)

const query = ref("")
const results = ref<MapLocationResult[]>([])
const loading = ref(false)
const searched = ref(false)
let abortController: AbortController | null = null

// OpenStreetMap forbids searching while someone types and bans the apps that do it:
// https://operations.osmfoundation.org/policies/nominatim/
const handleSearch = async () => {
  const trimmed = query.value.trim()
  if (!trimmed) return
  abortController?.abort()
  const { signal } = (abortController = new AbortController())
  loading.value = true
  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=5&q=${encodeURIComponent(trimmed)}`
    const response = await fetch(url, {
      signal,
      headers: { Accept: "application/json" }
    })
    if (!response.ok) throw new Error(response.statusText)
    const raw = (await response.json()) as Array<{
      display_name: string
      lon: string
      lat: string
    }>
    results.value = raw.map((item) => ({
      label: item.display_name,
      lng: Number(item.lon),
      lat: Number(item.lat)
    }))
  } catch {
    if (signal.aborted) return
    results.value = []
  }
  loading.value = false
  searched.value = true
}

const reset = () => {
  abortController?.abort()
  results.value = []
  loading.value = false
  searched.value = false
}

const handleSelect = (item: MapLocationResult) => {
  emit("select", item)
  query.value = item.label.split(",")[0] ?? item.label
  reset()
}

// The results belong to another text now
watch(query, reset)

onBeforeUnmount(() => {
  abortController?.abort()
})
</script>

<template>
  <form
    role="search"
    class="relative w-56 sm:w-64"
    @submit.prevent="handleSearch"
  >
    <tact-search-field
      v-model="query"
      size="sm"
      :placeholder="mapText?.searchPlaceholder ?? 'Search address...'"
    />

    <p
      v-if="loading || (searched && !results.length)"
      role="status"
      data-ui-panel="dropdown"
      class="border-border-200 bg-surface/95 text-fg-500 absolute inset-x-0 top-full z-20 mt-1 rounded-(--ui-dropdown-radius) border px-3.5 py-3 text-xs shadow-3 backdrop-blur-sm"
    >
      {{ loading ? (mapText?.searching ?? "Searching...") : messages.common.noResults }}
    </p>
    <div
      v-else-if="results.length"
      role="listbox"
      data-ui-panel="dropdown"
      :aria-label="mapText?.addressSuggestions ?? 'Address suggestions'"
      class="border-border-200 bg-surface/95 absolute inset-x-0 top-full z-20 mt-1 max-h-48 overflow-auto rounded-(--ui-dropdown-radius) border p-1 shadow-3 backdrop-blur-sm"
    >
      <button
        v-for="(item, idx) in results"
        :key="idx"
        type="button"
        role="option"
        aria-selected="false"
        class="hover:bg-surface-50 flex w-full cursor-pointer items-start gap-2 rounded-(--ui-radius-sm) px-2 py-1.5 text-start text-xs text-fg transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary focus-visible:outline-none"
        @click="() => handleSelect(item)"
      >
        <map-pin
          class="text-primary mt-0.5 size-3.5 shrink-0"
          aria-hidden="true"
        />
        <span class="line-clamp-2 leading-snug">{{ item.label }}</span>
      </button>
    </div>
  </form>
</template>
