<script setup lang="ts">
import { computed, onMounted, ref } from "vue"
import { useEventListener } from "@vueuse/core"
import TactTableOfContents from "../components/base/TactTableOfContents.vue"
import { useUiKitConfig } from "../composables/useUiKitConfig"
import type { MarkdownHeading } from "./types"

const props = defineProps<{
  headings: readonly MarkdownHeading[]
  label?: string
  depth?: number
  scrollContainer?: HTMLElement | null
  offset?: number
}>()
const { locale } = useUiKitConfig()
const navigationItems = computed(() => {
  const items = props.headings.filter((item) => item.depth <= (props.depth ?? 6))
  const level = Math.min(...items.map((item) => item.depth))
  return items.map((item) => ({ ...item, depth: item.depth - level }))
})

const route = ref("")
const updateRoute = () => {
  const hash = window.location.hash
  route.value = hash.startsWith("#/") ? hash.split("#", 2).join("#") : ""
}
onMounted(updateRoute)
useEventListener("hashchange", updateRoute)
const linkFor = (id: string) => route.value + "#" + encodeURIComponent(id)
</script>
<template>
  <tact-table-of-contents
    v-if="navigationItems.length"
    :scroll-container="props.scrollContainer"
    :offset="props.offset"
    :link-for="linkFor"
    :items="navigationItems"
    :label="props.label ?? (locale.code.startsWith('ru') ? 'Оглавление' : 'On this page')"
  />
</template>
