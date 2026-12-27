<script setup lang="ts">
import type { HTMLAttributes } from "vue"
import { cn } from "../../lib/cn"

const props = withDefaults(
  defineProps<{
    as?: string
    size?: "sm" | "md"
    class?: HTMLAttributes["class"]
  }>(),
  {
    as: "div",
    size: "sm",
    class: undefined
  }
)
</script>

<template>
  <component
    :is="props.as"
    :class="
      cn(
        'ui-prose min-w-0 max-w-full text-fg wrap-anywhere',
        props.size === 'md' ? 'text-base leading-relaxed' : 'text-sm leading-relaxed',
        props.class
      )
    "
  >
    <slot />
  </component>
</template>

<style scoped>
.ui-prose :deep(> :first-child) {
  margin-top: 0;
}
.ui-prose :deep(> :last-child) {
  margin-bottom: 0;
}
.ui-prose :deep(p) {
  margin: 0.5rem 0;
}
.ui-prose :deep(h1),
.ui-prose :deep(h2),
.ui-prose :deep(h3),
.ui-prose :deep(h4) {
  margin: 1rem 0 0.5rem;
  font-weight: 600;
  line-height: 1.3;
  color: var(--ui-fg);
}
.ui-prose :deep(ul),
.ui-prose :deep(ol) {
  margin: 0.5rem 0;
  padding-left: 1.25rem;
}
.ui-prose :deep(ul) {
  list-style-type: disc;
}
.ui-prose :deep(ol) {
  list-style-type: decimal;
}
.ui-prose :deep(li) {
  margin: 0.25rem 0;
}
.ui-prose :deep(table) {
  width: 100%;
  margin: 0.75rem 0;
  border-collapse: collapse;
  font-size: 0.8125rem;
  font-variant-numeric: tabular-nums;
}
.ui-prose :deep(th),
.ui-prose :deep(td) {
  padding: 0.5rem 0.75rem;
  text-align: left;
  border-bottom: 1px solid var(--ui-border-200);
}
.ui-prose :deep(th) {
  font-weight: 600;
  color: var(--ui-fg-500);
  background-color: var(--ui-surface-100);
}
.ui-prose :deep(blockquote) {
  margin: 0.75rem 0;
  border-left: 2px solid var(--ui-primary);
  padding: 0.25rem 0 0.25rem 0.75rem;
  color: var(--ui-fg-500);
}
.ui-prose :deep(code) {
  border-radius: var(--ui-radius-xs);
  background-color: var(--ui-surface-100);
  padding: 0.125rem 0.375rem;
  font-family: var(--ui-font-mono);
  font-size: 0.85em;
}
.ui-prose :deep(pre) {
  margin: 0.75rem 0;
  overflow-x: auto;
  border-radius: var(--ui-radius-sm);
  border: 1px solid var(--ui-border-200);
  background-color: var(--ui-surface-100);
  padding: 0.75rem 1rem;
}
.ui-prose :deep(pre code) {
  background-color: transparent;
  padding: 0;
}
.ui-prose :deep(hr) {
  margin: 1rem 0;
  border: 0;
  border-top: 1px solid var(--ui-border-200);
}
.ui-prose :deep(a) {
  color: var(--ui-primary-500);
  text-decoration: underline;
  text-underline-offset: 3px;
}
</style>
