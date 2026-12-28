import { computed, inject, type MaybeRefOrGetter, toValue } from "vue"
import { fieldKey } from "./useFormControl"

/** Links a form control to its error message and to the `TactFormField` around it. */
export const useFieldError = (
  fieldId: MaybeRefOrGetter<string>,
  error: MaybeRefOrGetter<string | undefined>,
  describedBy?: MaybeRefOrGetter<unknown>
) => {
  const field = inject(fieldKey, null)
  const errorId = computed(() => `${toValue(fieldId)}-error`)
  /** Also when it is the `TactFormField` that shows the message */
  const isInvalid = computed(
    () => Boolean(toValue(error)) || field?.attrs.value["aria-invalid"] === true
  )

  // Keys are added only when needed: an explicit `undefined` would erase attributes set elsewhere.
  const errorAttrs = computed(() => {
    const hasError = Boolean(toValue(error))
    const links = field?.attrs.value
    const ids = [
      ...new Set(
        [toValue(describedBy), links?.["aria-describedby"], hasError && errorId.value]
          .filter(Boolean)
          .flatMap((value) => String(value).trim().split(/\s+/))
          .filter(Boolean)
      )
    ].join(" ")
    return {
      ...(isInvalid.value && { "aria-invalid": true }),
      ...(ids && { "aria-describedby": ids })
    }
  })

  return { errorId, errorAttrs, isInvalid }
}
