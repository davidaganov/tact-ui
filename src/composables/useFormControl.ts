import {
  computed,
  inject,
  type InjectionKey,
  onBeforeUnmount,
  provide,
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

export interface FormControl {
  /** The id that the app gave to the control */
  id: () => string | undefined
  value: () => unknown
  isEmpty: () => boolean
  /** The control shows an error of its own, like an end before the start */
  isInvalid: () => boolean
  reset: () => void
}

export const formKey: InjectionKey<{
  register: (field: FormField) => () => void
  errors: () => Record<string, string | undefined> | undefined
  mode: () => "onSubmit" | "onChange" | "onBlur"
}> = Symbol("TactForm")

/** What `TactFormField` tells the controls inside it */
export const fieldKey: InjectionKey<{
  /** An id for the control that the label belongs to */
  idFor: (control: FormControl) => string | undefined
  /** The id of that label */
  labelFor: (control: FormControl) => string | undefined
  attrs: Ref<Record<string, string | boolean>>
  connect: (control: FormControl) => () => void
  change: () => void
} | null> = Symbol("TactFormField")

const isEmptyValue = (value: unknown): boolean => {
  if (value == null || value === false || value === "") return true
  if (Array.isArray(value)) return !value.length
  // Both ends of a range are needed
  return typeof value === "object" && Object.values(value).some(isEmptyValue)
}

interface FormControlOptions {
  id?: () => string | undefined
  /** An id for a control outside of a field */
  fallbackId?: string
  /** The control is the root element, so an `id` attribute of the component is its id */
  isRoot?: boolean
  /** Clears what the model does not hold, like a tag that is being typed */
  reset?: () => void
  isEmpty?: () => boolean
  isInvalid?: () => boolean
  /** The id of a label that the control shows itself, it comes before the one of the field */
  labelId?: () => string | undefined
  /** The control has a name already, like an `aria-label` */
  isNamed?: () => boolean
}

/** Connects a control to the `TactFormField` around it: its value, its id and the messages. */
export const useFormControl = <T>(model: Ref<T>, options: FormControlOptions = {}) => {
  const attrs = useAttrs()
  const field = inject(fieldKey, null)
  const initial = model.value
  const control: FormControl = {
    id: () => (options.isRoot ? (attrs.id as string | undefined) : options.id?.()),
    value: () => model.value,
    isEmpty: options.isEmpty ?? (() => isEmptyValue(model.value)),
    isInvalid: options.isInvalid ?? (() => false),
    reset: () => {
      options.reset?.()
      model.value = initial
    }
  }
  if (field) {
    // Not inside of the hook: Nuxt removes the hook and its argument from the code for the server
    const disconnect = field.connect(control)
    onBeforeUnmount(disconnect)
    watch(model, field.change)
  }
  // The parts of a control, like the search of a select, are no fields of their own
  provide(fieldKey, null)

  const fieldAttrs = computed<Record<string, string | boolean>>(() => {
    const links = field?.attrs.value ?? {}
    const ids = [attrs["aria-describedby"], links["aria-describedby"]].filter(Boolean).join(" ")
    return { ...links, ...(ids && { "aria-describedby": ids }) }
  })

  const controlId = computed(() => control.id() ?? field?.idFor(control) ?? options.fallbackId)
  const labelId = computed(() => {
    const isNamed = options.isNamed?.() || attrs["aria-label"] || attrs["aria-labelledby"]
    return isNamed ? undefined : (options.labelId?.() ?? field?.labelFor(control))
  })

  /**
   * With the id and the name, for the role `group`, which cannot be `aria-required` and which a
   * `<label>` does not name. Without a field there is no key `id`: `undefined` would erase the id
   * that Reka UI gives to a trigger.
   */
  const groupAttrs = computed(() => {
    const { "aria-required": _required, ...links } = fieldAttrs.value
    return {
      ...links,
      ...(controlId.value && { id: controlId.value }),
      ...(labelId.value && { "aria-labelledby": labelId.value })
    }
  })

  return {
    controlId,
    labelId,
    fieldAttrs,
    groupAttrs,
    /**
     * For what has a name already, like a button that shows the value. The label comes before it,
     * a `<label>` alone would replace it.
     */
    buttonAttrs: computed(() =>
      labelId.value && controlId.value
        ? { ...groupAttrs.value, "aria-labelledby": `${labelId.value} ${controlId.value}` }
        : groupAttrs.value
    )
  }
}
