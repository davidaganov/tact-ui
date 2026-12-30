<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from "vue"
import { ArrowLeft, ArrowRight, Check, RotateCcw } from "@lucide/vue"
import TactButton from "../components/ui/TactButton.vue"
import TactStatusBadge from "../components/ui/TactStatusBadge.vue"
import TactStepper from "../components/ui/TactStepper.vue"
import { useAddonConfig } from "../composables/useAddonConfig"
import translations from "./messages.json"
import { toZodTypedSchema, type ZodLikeSchema } from "./zodSchema"

export interface FormWizardStep {
  id: string
  title: string
  description?: string
  schema?: ZodLikeSchema<Record<string, unknown>>
}

interface PersistedWizardDraft {
  values: Record<string, unknown>
  activeStep?: number
  highestStep?: number
}

/** The key of an error that belongs to no field, like a `refine` of the whole object */
const WHOLE_STEP = ""

const props = withDefaults(
  defineProps<{
    steps: readonly FormWizardStep[]
    initialValues?: Record<string, unknown>
    draftKey?: string
    submitLabel?: string
    nextLabel?: string
    backLabel?: string
  }>(),
  {
    initialValues: () => ({}),
    draftKey: undefined,
    submitLabel: undefined,
    nextLabel: undefined,
    backLabel: undefined
  }
)

const { messages } = useAddonConfig("forms", translations)
const formsText = computed(() => messages.value.forms)
const resolvedSubmitLabel = computed(() => props.submitLabel ?? formsText.value?.finish ?? "Finish")
const resolvedNextLabel = computed(
  () => props.nextLabel ?? formsText.value?.next ?? messages.value.common.next ?? "Next"
)
const resolvedBackLabel = computed(
  () => props.backLabel ?? formsText.value?.back ?? messages.value.common.back ?? "Back"
)

const emit = defineEmits<{
  submit: [values: Record<string, unknown>]
  "step-change": [index: number]
}>()

const formRef = ref<HTMLFormElement | null>(null)
const activeStep = ref(0)
const highestStep = ref(0)
const values = ref<Record<string, unknown>>({ ...props.initialValues })
const errors = ref<Record<string, string | undefined>>({})
const dirty = ref(false)
const draftSaved = ref(false)
const submitting = ref(false)

const currentStep = computed(() => props.steps[activeStep.value] ?? null)
const isFirst = computed(() => activeStep.value === 0)
const isLast = computed(() => activeStep.value >= props.steps.length - 1)

const stepperItems = computed(() =>
  props.steps.map((step, index) => ({
    label: step.title,
    disabled: index > highestStep.value,
    error:
      index === activeStep.value && Object.values(errors.value).some(Boolean)
        ? (formsText.value?.fixErrors ?? "Fix errors to continue")
        : undefined
  }))
)

const persistDraft = () => {
  if (!props.draftKey || typeof window === "undefined") return
  try {
    const payload: PersistedWizardDraft = {
      values: values.value,
      activeStep: activeStep.value,
      highestStep: highestStep.value
    }
    window.localStorage.setItem(props.draftKey, JSON.stringify(payload))
    draftSaved.value = true
  } catch {
    draftSaved.value = false
  }
}

const clearDraft = () => {
  if (props.draftKey && typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(props.draftKey)
    } catch {
      /* ignore storage restrictions */
    }
  }
  draftSaved.value = false
}

const flushActiveInput = async () => {
  if (typeof document === "undefined") return
  const active = document.activeElement
  if (
    active instanceof HTMLElement &&
    formRef.value?.contains(active) &&
    (active.tagName === "INPUT" || active.tagName === "TEXTAREA")
  ) {
    active.blur()
    await nextTick()
  }
}

const setFieldValue = (name: string, value: unknown) => {
  dirty.value = true
  values.value = { ...values.value, [name]: value }
  // The rule for the whole step may be fulfilled now
  const { [name]: _own, [WHOLE_STEP]: _step, ...others } = errors.value
  errors.value = others
  persistDraft()
}

/**
 * Gives the values as the schema returns them, or `null` and the errors. The fields keep what was
 * typed: a schema with a `transform` would not accept its own result the next time.
 */
const validateStepAt = async (stepIndex: number) => {
  const schema = props.steps[stepIndex]?.schema
  const parsed = schema && (await toZodTypedSchema(schema).parse(values.value))
  if (!parsed?.errors.length) {
    errors.value = {}
    return parsed?.value ?? {}
  }
  const map: Record<string, string> = {}
  for (const err of parsed.errors) {
    if (err.errors[0]) map[err.path ?? WHOLE_STEP] = err.errors[0]
  }
  errors.value = map
  return null
}

const showStep = (index: number) => {
  if (index === activeStep.value) return
  activeStep.value = index
  emit("step-change", index)
}

const goToStep = async (targetIndex: number) => {
  if (targetIndex < 0 || targetIndex >= props.steps.length || targetIndex === activeStep.value) {
    return
  }
  await flushActiveInput()

  if (targetIndex < activeStep.value) {
    errors.value = {}
    activeStep.value = targetIndex
    persistDraft()
    emit("step-change", targetIndex)
    return
  }

  if (targetIndex > highestStep.value) return

  for (let idx = activeStep.value; idx < targetIndex; idx++) {
    if (!(await validateStepAt(idx))) {
      showStep(idx)
      return
    }
  }

  errors.value = {}
  activeStep.value = targetIndex
  highestStep.value = Math.max(highestStep.value, targetIndex)
  persistDraft()
  emit("step-change", targetIndex)
}

const stepperModel = computed({
  get: () => activeStep.value + 1,
  set: (stepNumber: number) => {
    void goToStep(stepNumber - 1)
  }
})

const handleBack = async () => {
  if (isFirst.value) return
  await goToStep(activeStep.value - 1)
}

const handleNextOrSubmit = async () => {
  submitting.value = true
  try {
    await flushActiveInput()
    if (isLast.value) {
      const result = { ...values.value }
      for (const index of props.steps.keys()) {
        const parsed = await validateStepAt(index)
        if (!parsed) {
          showStep(index)
          return
        }
        Object.assign(result, parsed)
      }
      clearDraft()
      emit("submit", result)
    } else {
      if (!(await validateStepAt(activeStep.value))) return
      const nextIndex = activeStep.value + 1
      activeStep.value = nextIndex
      highestStep.value = Math.max(highestStep.value, nextIndex)
      persistDraft()
      emit("step-change", nextIndex)
    }
  } finally {
    submitting.value = false
  }
}

const handleResetDraft = () => {
  clearDraft()
  dirty.value = false
  values.value = { ...props.initialValues }
  errors.value = {}
  activeStep.value = 0
  highestStep.value = 0
}

onMounted(() => {
  if (!props.draftKey || typeof window === "undefined") return
  try {
    const raw = window.localStorage.getItem(props.draftKey)
    if (!raw) return
    const parsed = JSON.parse(raw) as PersistedWizardDraft | Record<string, unknown>
    if (
      parsed &&
      typeof parsed === "object" &&
      "values" in parsed &&
      parsed.values &&
      typeof parsed.values === "object"
    ) {
      const draft = parsed as PersistedWizardDraft
      values.value = { ...props.initialValues, ...draft.values }
      const maxIndex = Math.max(0, props.steps.length - 1)
      if (typeof draft.highestStep === "number") {
        highestStep.value = Math.max(0, Math.min(maxIndex, draft.highestStep))
      }
      if (typeof draft.activeStep === "number") {
        activeStep.value = Math.max(0, Math.min(highestStep.value, draft.activeStep))
      }
    } else if (parsed && typeof parsed === "object") {
      values.value = { ...props.initialValues, ...parsed }
    }
    dirty.value = true
    draftSaved.value = true
  } catch {
    /* ignore corrupt draft */
  }
})

defineExpose({
  /** The draft is gone with `submit`. An app that could not save the values can bring it back. */
  saveDraft: persistDraft,
  clearDraft
})

watch(
  () => props.initialValues,
  (next) => {
    if (!dirty.value && !draftSaved.value) {
      values.value = { ...next }
    }
  }
)
</script>

<template>
  <form
    ref="formRef"
    novalidate
    class="border-border-200 bg-surface w-full min-w-0 space-y-5 rounded-(--ui-card-radius) border p-4"
    @submit.prevent="handleNextOrSubmit"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <tact-stepper
        v-model="stepperModel"
        :label="formsText?.steps ?? 'Form steps'"
        :linear="false"
        :steps="stepperItems"
        class="flex-1"
      />
      <tact-status-badge
        v-if="draftSaved"
        size="xxs"
        color="info"
        variant="soft"
        :label="formsText?.draftSaved ?? 'Draft saved'"
      />
    </div>

    <div
      v-if="currentStep"
      :key="currentStep.id"
      class="min-w-0 space-y-3"
    >
      <slot
        name="step"
        :step="currentStep"
        :step-index="activeStep"
        :highest-step="highestStep"
        :values="values"
        :errors="errors"
        :set-field-value="setFieldValue"
      />
    </div>

    <p
      v-if="errors[WHOLE_STEP]"
      role="alert"
      class="text-danger-ink text-sm"
    >
      {{ errors[WHOLE_STEP] }}
    </p>

    <div class="border-border-100 flex flex-wrap items-center justify-between gap-2 border-t pt-3">
      <div class="flex items-center gap-1.5">
        <tact-button
          type="button"
          size="sm"
          color="neutral"
          variant="outline"
          :prepend-icon="ArrowLeft"
          :disabled="isFirst"
          @click="handleBack"
        >
          {{ resolvedBackLabel }}
        </tact-button>
        <tact-button
          v-if="draftSaved"
          type="button"
          size="xs"
          color="neutral"
          variant="ghost"
          :icon="RotateCcw"
          :aria-label="formsText?.resetDraft ?? 'Reset draft'"
          :title="formsText?.resetDraft ?? 'Reset draft'"
          @click="handleResetDraft"
        />
      </div>

      <tact-button
        type="submit"
        size="sm"
        :loading="submitting"
        :append-icon="isLast ? Check : ArrowRight"
      >
        {{ isLast ? resolvedSubmitLabel : resolvedNextLabel }}
      </tact-button>
    </div>
  </form>
</template>
