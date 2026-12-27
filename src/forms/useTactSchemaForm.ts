import { type FormContext, type GenericObject, type TypedSchema, useForm } from "vee-validate"
import { toZodTypedSchema, type ZodLikeSchema } from "./zodSchema"

export interface TactSchemaFormOptions<TValues extends GenericObject> {
  schema: ZodLikeSchema<TValues> | TypedSchema<TValues, TValues>
  initialValues?: Partial<TValues>
  validateOnMount?: boolean
}

export type TactSchemaFormReturn<TValues extends GenericObject> = FormContext<TValues, TValues> & {
  applyServerErrors: (errors: Record<string, string | undefined>) => void
}

const isTypedSchema = <TValues extends GenericObject>(
  schema: ZodLikeSchema<TValues> | TypedSchema<TValues, TValues>
): schema is TypedSchema<TValues, TValues> =>
  "__type" in schema && schema.__type === "VVTypedSchema"

export const useTactSchemaForm = <TValues extends GenericObject>(
  options: TactSchemaFormOptions<TValues>
): TactSchemaFormReturn<TValues> => {
  const validationSchema = isTypedSchema(options.schema)
    ? options.schema
    : toZodTypedSchema(options.schema)

  const form = useForm<TValues>({
    validationSchema,
    initialValues: options.initialValues as never,
    validateOnMount: options.validateOnMount ?? false
  })

  const applyServerErrors = (errors: Record<string, string | undefined>) => {
    const mapped: Record<string, string> = {}
    for (const [key, message] of Object.entries(errors)) {
      if (message) mapped[key] = message
    }
    form.setErrors(mapped as never)
  }

  return {
    ...form,
    applyServerErrors
  }
}
