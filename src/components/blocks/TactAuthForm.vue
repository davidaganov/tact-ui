<script setup lang="ts">
import { ref } from "vue"
import { useUiParts } from "../../composables/useUiParts"
import type { UiParts } from "../../types"
import TactAlert from "../ui/TactAlert.vue"
import TactButton from "../ui/TactButton.vue"
import TactInput from "../ui/TactInput.vue"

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
    :class="part('root', 'min-w-0 space-y-(--ui-gap)')"
    @submit.prevent="submit"
  >
    <slot name="header" />
    <div :class="part('fields', 'space-y-3')">
      <tact-input
        v-model="email"
        required
        autocomplete="username"
        type="email"
        :label="props.emailLabel"
      />
      <tact-input
        v-model="password"
        required
        autocomplete="current-password"
        type="password"
        :label="props.passwordLabel"
      />
      <slot />
    </div>
    <tact-alert
      v-if="props.error"
      color="danger"
    >
      {{ props.error }}
    </tact-alert>
    <tact-button
      type="submit"
      :loading="props.loading"
      :class="part('submit', 'w-full')"
    >
      {{ props.submitLabel }}
    </tact-button>
    <slot name="footer" />
  </form>
</template>
