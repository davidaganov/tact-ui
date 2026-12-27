import type { GenericObject, TypedSchema, TypedSchemaError } from "vee-validate"

export interface ZodLikeIssue {
  path: readonly PropertyKey[]
  message: string
}

export interface ZodLikeSchema<TOutput = GenericObject, TInput = TOutput> {
  safeParseAsync: (
    data: unknown
  ) => Promise<
    | { success: true; data: TOutput }
    | { success: false; error: { issues: readonly ZodLikeIssue[] } }
  >
  _input?: TInput
  _output?: TOutput
}

const formatIssuePath = (path: readonly PropertyKey[]): string => {
  let result = ""
  for (const segment of path) {
    if (typeof segment === "number") {
      result += `[${segment}]`
    } else {
      const key = String(segment)
      result += result ? `.${key}` : key
    }
  }
  return result
}

export const toZodTypedSchema = <TOutput extends GenericObject, TInput = TOutput>(
  schema: ZodLikeSchema<TOutput, TInput>
): TypedSchema<TInput, TOutput> => ({
  __type: "VVTypedSchema",
  async parse(values) {
    const result = await schema.safeParseAsync(values)
    if (result.success) {
      return { value: result.data, errors: [] }
    }
    const byPath = new Map<string, string[]>()
    for (const issue of result.error.issues) {
      const path = formatIssuePath(issue.path)
      const list = byPath.get(path)
      if (list) list.push(issue.message)
      else byPath.set(path, [issue.message])
    }
    const errors: TypedSchemaError[] = Array.from(byPath.entries(), ([path, list]) => ({
      path: path || undefined,
      errors: list
    }))
    return { errors }
  }
})
