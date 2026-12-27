import {
  computed,
  inject,
  type InjectionKey,
  onBeforeUnmount,
  type Ref,
  useAttrs,
  watch
} from "vue"

export interface FormField {
  validate: () => boolean
  reset: () => void
  value: () => unknown
  name: () => string | undefined
}

export const formKey: InjectionKey<{
  register: (field: FormField) => () => void
  errors: () => Record<string, string | undefined> | undefined
  mode: () => "onSubmit" | "onChange" | "onBlur"
}> = Symbol("TactForm")

export const fieldKey: InjectionKey<{
  id: Ref<string>
  attrs: Ref<Record<string, string | boolean>>
  connect: (control: Pick<FormField, "reset" | "value">) => () => void
  change: () => void
} | null> = Symbol("TactFormField")

export const useFormControl = <T>(
  model: Ref<T>,
  id: () => string | undefined,
  resetDraft?: () => void
) => {
  const attrs = useAttrs()
  const field = inject(fieldKey, null)
  if (field) {
    const initial = model.value
    const disconnect = field.connect({
      value: () => model.value,
      reset: () => {
        resetDraft?.()
        model.value = initial
      }
    })
    onBeforeUnmount(disconnect)
    watch(model, field.change)
  }
  return {
    controlId: computed(() => field?.id.value ?? id()),
    fieldAttrs: computed<Record<string, string | boolean>>(() => {
      const links = field?.attrs.value ?? {}
      const ids = [attrs["aria-describedby"], links["aria-describedby"]].filter(Boolean).join(" ")
      return { ...links, ...(ids && { "aria-describedby": ids }) }
    })
  }
}
