import { readdirSync, readFileSync } from "node:fs"
import { resolve } from "node:path"
import ts from "typescript"
import { parse } from "vue/compiler-sfc"

const srcDir = resolve(import.meta.dirname, "../src")
const readSrc = (file) => readFileSync(resolve(srcDir, file), "utf8")
const parseTs = (text) => ts.createSourceFile("component.ts", text, ts.ScriptTarget.Latest, true)

const readTypes = () => {
  const aliases = new Map()
  const declarations = new Map()
  const parts = new Map()

  for (const file of readdirSync(resolve(srcDir, "types")).filter((n) => n.endsWith(".ts"))) {
    for (const node of parseTs(readSrc("types/" + file)).statements) {
      if (ts.isTypeAliasDeclaration(node)) aliases.set(node.name.text, node.type.getText())
      if (ts.isTypeAliasDeclaration(node) || ts.isInterfaceDeclaration(node)) {
        declarations.set(node.name.text, node)
      }
      if (ts.isInterfaceDeclaration(node) && node.name.text === "UiPartNames") {
        for (const field of node.members) {
          if (ts.isPropertySignature(field)) {
            parts.set(field.name.getText(), field.type?.getText() ?? "")
          }
        }
      }
    }
  }

  return { aliases, declarations, parts }
}

/** Members of an inline type or of a type from `src/types`, including everything it extends. */
const membersOf = (type, declarations) => {
  if (ts.isTypeLiteralNode(type)) return type.members.map((node) => ({ node }))
  if (ts.isIntersectionTypeNode(type)) {
    return type.types.flatMap((part) => membersOf(part, declarations))
  }

  let name
  if (ts.isTypeReferenceNode(type)) name = type.typeName.getText()
  else if (ts.isExpressionWithTypeArguments(type)) name = type.expression.getText()
  if (name === "Partial") {
    const members = membersOf(type.typeArguments[0], declarations)
    return members.map(({ node }) => ({ node, isOptional: true }))
  }

  const declaration = declarations.get(name)
  if (!declaration) return []
  if (ts.isTypeAliasDeclaration(declaration)) return membersOf(declaration.type, declarations)

  const inherited = (declaration.heritageClauses ?? [])
    .flatMap((clause) => clause.types)
    .flatMap((parent) => membersOf(parent, declarations))
  return [...declaration.members.map((node) => ({ node })), ...inherited]
}

const readSlots = (source) =>
  [...source.matchAll(/<slot(?=\s|\/|>)([^>]*)>/g)]
    // `:name="name"` forwards the slots of the parent and does not declare a slot
    .filter(([, attributes]) => !/:name="\w+"/.test(attributes))
    .map(([, attributes]) => attributes.match(/name="([^"]+)"/)?.[1] ?? "default")

/**
 * Describes every exported component: props, events, slots and `ui` parts.
 * @param {{ includeAddons?: boolean }} [options]
 */
export const buildCatalog = (options = {}) => {
  const includeAddons = Boolean(options.includeAddons)
  const { aliases, declarations, parts } = readTypes()
  const entries = [
    ...[...readSrc("index.ts").matchAll(/default as (\w+)\s*\} from "(.+?\.vue)"/g)].map(
      ([, name, relPath]) => ({ name, relPath, pkg: undefined })
    ),
    ...(includeAddons
      ? [
          { dir: "charts", pkg: "tact-ui/charts", group: "charts" },
          { dir: "code", pkg: "tact-ui/code", group: "code" },
          { dir: "editor", pkg: "tact-ui/editor", group: "editor" },
          { dir: "table", pkg: "tact-ui/table", group: "table" },
          { dir: "forms", pkg: "tact-ui/forms", group: "forms" },
          { dir: "kanban", pkg: "tact-ui/kanban", group: "kanban" },
          { dir: "maps", pkg: "tact-ui/maps", group: "maps" },
          { dir: "motion", pkg: "tact-ui/motion", group: "motion" },
          { dir: "dates-adv", pkg: "tact-ui/dates-adv", group: "dates-adv" }
        ].flatMap(({ dir, pkg, group }) =>
          [...readSrc(`${dir}/index.ts`).matchAll(/default as (\w+)\s*\} from "(.+?\.vue)"/g)].map(
            ([, name, relPath]) => ({
              name,
              relPath: `./${dir}/` + relPath.replace(/^\.\//, ""),
              pkg,
              addonGroup: group
            })
          )
        )
      : [])
  ]

  return entries
    .map(({ name, relPath, pkg, addonGroup }) => {
      const file = readSrc(relPath)
      const { descriptor } = parse(file)
      const props = []
      const events = []
      const methods = []
      const defaults = new Map()

      const visit = (node) => {
        if (ts.isCallExpression(node)) {
          const macro = node.expression.getText()
          const type = node.typeArguments?.[0]
          if (macro === "withDefaults") {
            const values = node.arguments[1]
            if (values && ts.isObjectLiteralExpression(values)) {
              for (const prop of values.properties) {
                if (ts.isPropertyAssignment(prop)) {
                  defaults.set(prop.name.getText(), prop.initializer.getText())
                }
              }
            }
          }
          if (macro === "defineProps" && type) {
            for (const { node: prop, isOptional } of membersOf(type, declarations)) {
              if (!ts.isPropertySignature(prop)) continue
              const key = prop.name.getText()
              const raw = prop.type?.getText() ?? "unknown"
              const expanded = aliases.get(raw)
              const value = defaults.get(key)
              props.push({
                name: key,
                type: expanded?.includes('"') ? expanded : raw,
                required: !prop.questionToken && !isOptional,
                initial: value === "undefined" ? undefined : value
              })
            }
          }
          if (macro === "defineEmits" && type) {
            const members = membersOf(type, declarations)
            events.push(...members.map((m) => m.node.getText().replace(/\s+/g, " ").trim()))
          }
          if (macro === "defineModel") {
            const arg = node.arguments[0]
            const key = arg && ts.isStringLiteral(arg) ? arg.text : "modelValue"
            props.push({
              name: key,
              type: type?.getText() ?? "unknown",
              required: node.getText().includes("required: true")
            })
            events.push("update:" + key)
          }
          if (macro === "defineExpose") {
            const exposed = node.arguments[0]
            if (exposed && ts.isObjectLiteralExpression(exposed)) {
              for (const prop of exposed.properties) {
                if (ts.isPropertyAssignment(prop) || ts.isShorthandPropertyAssignment(prop)) {
                  methods.push(prop.name.getText())
                }
              }
            }
          }
        }
        ts.forEachChild(node, visit)
      }
      visit(parseTs(descriptor.scriptSetup?.content ?? ""))

      const slots = readSlots(file)
      if (name === "TactButton") slots.push("default", "icon-left", "icon-right")

      const dataAttributes = [
        ...new Set(
          [...file.matchAll(/\b(data-[a-z][a-z0-9-]*)(?=[\s="':\]])/g)]
            .map(([, attr]) => attr)
            .filter((attr) => attr !== "data-testid")
        )
      ].sort()

      const cssTokens = [
        ...new Set([...file.matchAll(/(--ui-[a-z0-9-]+)/g)].map(([, token]) => token))
      ].sort()

      return {
        name,
        group: addonGroup ?? (relPath.split("/")[2] ?? "ui"),
        ...(pkg ? { pkg } : {}),
        source: "src/" + relPath.replace(/^\.\//, ""),
        props,
        slots: [...new Set(slots)],
        events,
        methods: [...new Set(methods)],
        dataAttributes,
        cssTokens,
        parts:
          parts
            .get(name.replace(/^Tact/, ""))
            ?.replaceAll('"', "")
            .split(/\s*\|\s*/)
            .filter(Boolean) ?? []
      }
    })
    .sort((a, b) => a.name.localeCompare(b.name))
}

export const buildPlaygroundCatalog = () => buildCatalog({ includeAddons: true })
