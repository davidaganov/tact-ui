<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from "vue"
import { MapPin } from "@lucide/vue"
import TactSearchField from "../components/base/filter/TactSearchField.vue"
import { useUiKitConfig } from "../composables/useUiKitConfig"
import type { MapLocationResult } from "./types"

const emit = defineEmits<{
  select: [location: MapLocationResult]
}>()

const { messages } = useUiKitConfig()
const mapText = computed(() => messages.value.maps)

const query = ref("")
const results = ref<MapLocationResult[]>([])
const loading = ref(false)
let timer: ReturnType<typeof setTimeout> | undefined
let abortController: AbortController | null = null

const searchAddress = async (text: string) => {
  const trimmed = text.trim()
  if (trimmed.length < 3) {
    results.value = []
    return
  }
  abortController?.abort()
  abortController = new AbortController()
  loading.value = true
  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=5&q=${encodeURIComponent(trimmed)}`
    const response = await fetch(url, {
      signal: abortController.signal,
      headers: { Accept: "application/json" }
    })
    if (!response.ok) return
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
    results.value = []
  } finally {
    loading.value = false
  }
}

const handleSelect = (item: MapLocationResult) => {
  emit("select", item)
  query.value = item.label.split(",")[0] ?? item.label
  results.value = []
}

watch(query, (val) => {
  clearTimeout(timer)
  if (!val.trim()) {
    results.value = []
    return
  }
  timer = setTimeout(() => {
    void searchAddress(val)
  }, 350)
})

onBeforeUnmount(() => {
  clearTimeout(timer)
  abortController?.abort()
})
</script>

<template>
  <div class="relative w-56 sm:w-64">
    <tact-search-field
      v-model="query"
      size="sm"
      :placeholder="mapText?.searchPlaceholder ?? 'Search address...'"
    />

    <div
      v-if="results.length || loading"
      role="listbox"
      :aria-label="mapText?.addressSuggestions ?? 'Address suggestions'"
      class="border-border-200 bg-surface/95 absolute inset-x-0 top-full z-20 mt-1 max-h-48 overflow-auto rounded-(--ui-dropdown-radius) border p-1 shadow-3 backdrop-blur-sm"
    >
      <p
        v-if="loading && !results.length"
        class="text-fg-500 px-2.5 py-2 text-xs"
      >
        {{ mapText?.searching ?? "Searching..." }}
      </p>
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
  </div>
</template>
