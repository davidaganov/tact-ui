<script setup lang="ts">
import { ref } from "vue"
import { useUiParts } from "../../composables/useUiParts"
import type { UiParts } from "../../types"
import UiAlert from "../ui/UiAlert.vue"
import UiButton from "../ui/UiButton.vue"
import UiInput from "../ui/UiInput.vue"

const props = defineProps<{
  ui?: UiParts<"AuthForm">
  emailLabel: string
  passwordLabel: string
  submitLabel: string
  loading?: boolean
  error?: string
}>()
const email = ref("")
const password = ref("")
const emit = defineEmits<{ submit: [credentials: { email: string; password: string }] }>()
const submit = () => {
  if (props.loading) return
  emit("submit", { email: email.value, password: password.value })
}
const part = useUiParts("AuthForm", props)
</script>
<template>
  <form
    :class="part('root', 'space-y-4')"
    @submit.prevent="submit"
  >
    <slot name="header" />
    <div :class="part('fields', 'space-y-3')">
      <ui-input
        v-model="email"
        required
        autocomplete="username"
        type="email"
        :label="props.emailLabel"
      />
      <ui-input
        v-model="password"
        required
        autocomplete="current-password"
        type="password"
        :label="props.passwordLabel"
      />
      <slot />
    </div>
    <ui-alert
      v-if="props.error"
      color="danger"
    >
      {{ props.error }}
    </ui-alert>
    <ui-button
      type="submit"
      :loading="props.loading"
      :class="part('submit', 'w-full')"
    >
      {{ props.submitLabel }}
    </ui-button>
    <slot name="footer" />
  </form>
</template>
