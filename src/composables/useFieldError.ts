import { computed, type MaybeRefOrGetter, toValue } from "vue"

/** Links a form control to its error message for assistive technology. */
export const useFieldError = (
  fieldId: MaybeRefOrGetter<string>,
  error: MaybeRefOrGetter<string | undefined>,
  describedBy?: MaybeRefOrGetter<unknown>
) => {
  const errorId = computed(() => `${toValue(fieldId)}-error`)

  // Keys are added only when needed: an explicit `undefined` would erase attributes set elsewhere.
  const errorAttrs = computed(() => {
    const invalid = Boolean(toValue(error))
    const ids = [toValue(describedBy), invalid && errorId.value].filter(Boolean).join(" ")
    return {
      ...(invalid && { "aria-invalid": true }),
      ...(ids && { "aria-describedby": ids })
    }
  })

  return { errorId, errorAttrs }
}
