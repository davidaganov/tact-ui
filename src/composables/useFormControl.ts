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
  /** The control is the root element, so an `id` attribute of the component is its id */
  isRoot?: boolean
  /** Clears what the model does not hold, like a tag that is being typed */
  reset?: () => void
  isEmpty?: () => boolean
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

  const controlId = computed(() => control.id() ?? field?.idFor(control))

  return {
    controlId,
    fieldAttrs,
    /**
     * With the id, for the role `group` and for buttons, which cannot be `aria-required`. Without a
     * field there is no key `id`: `undefined` would erase the id that Reka UI gives to a trigger.
     */
    groupAttrs: computed(() => {
      const { "aria-required": _required, ...links } = fieldAttrs.value
      return controlId.value ? { ...links, id: controlId.value } : links
    })
  }
}
