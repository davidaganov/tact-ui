import { computed, inject, type InjectionKey, type MaybeRefOrGetter, type Ref, toValue } from "vue"

interface FormFieldContext {
  /** Id of the hint or the error under the control */
  describedBy: Readonly<Ref<string | undefined>>
  invalid: Readonly<Ref<boolean>>
}

/** What `TactFormField` tells the control inside it */
export const FORM_FIELD_KEY: InjectionKey<FormFieldContext> = Symbol("ui-form-field")

/** Links a form control to its error message and to the `TactFormField` around it. */
export const useFieldError = (
  fieldId: MaybeRefOrGetter<string>,
  error: MaybeRefOrGetter<string | undefined>,
  describedBy?: MaybeRefOrGetter<unknown>
) => {
  const formField = inject(FORM_FIELD_KEY, undefined)
  const errorId = computed(() => `${toValue(fieldId)}-error`)

  // Keys are added only when needed: an explicit `undefined` would erase attributes set elsewhere.
  const errorAttrs = computed(() => {
    const hasError = Boolean(toValue(error))
    const ids = [
      ...new Set(
        [toValue(describedBy), formField?.describedBy.value, hasError && errorId.value]
          .filter(Boolean)
          .flatMap((value) => String(value).trim().split(/\s+/))
          .filter(Boolean)
      )
    ].join(" ")
    return {
      ...((hasError || formField?.invalid.value) && { "aria-invalid": true }),
      ...(ids && { "aria-describedby": ids })
    }
  })

  return { errorId, errorAttrs }
}
