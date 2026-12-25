import { readdirSync, readFileSync } from "node:fs"
import { resolve } from "node:path"
import ts from "typescript"
import type { Plugin } from "vite"
import { parse } from "vue/compiler-sfc"

const root = resolve(import.meta.dirname, "../src")
const read = (file: string) => readFileSync(resolve(root, file), "utf8")
const source = (text: string) =>
  ts.createSourceFile("component.ts", text, ts.ScriptTarget.Latest, true)
const buildCatalog = () => {
  const aliases = new Map<string, string>()
  const parts = new Map<string, string>()
  for (const file of readdirSync(resolve(root, "types")).filter((name) => name.endsWith(".ts"))) {
    const ast = source(read("types/" + file))
    for (const node of ast.statements) {
      if (ts.isTypeAliasDeclaration(node)) aliases.set(node.name.text, node.type.getText())
      if (ts.isInterfaceDeclaration(node) && node.name.text === "UiPartNames")
        for (const field of node.members) {
          if (ts.isPropertySignature(field))
            parts.set(field.name.getText(), field.type?.getText() ?? "")
        }
    }
  }
  const entries = [...read("index.ts").matchAll(/default as (\w+)\s*\} from "(.+?\.vue)"/g)]
  return entries
    .map(([, name, path]) => {
      const file = read(path)
      const { descriptor } = parse(file)
      const ast = source(descriptor.scriptSetup?.content ?? "")
      const props: { name: string; type: string; required: boolean; initial?: string }[] = []
      const events: string[] = []
      const defaults = new Map<string, string>()
      const visit = (node: ts.Node) => {
        if (ts.isCallExpression(node)) {
          const macro = node.expression.getText()
          const type = node.typeArguments?.[0]
          if (macro === "withDefaults") {
            const obj = node.arguments[1]
            if (obj && ts.isObjectLiteralExpression(obj))
              for (const prop of obj.properties)
                if (ts.isPropertyAssignment(prop))
                  defaults.set(prop.name.getText(), prop.initializer.getText())
          }
          if (macro === "defineProps" && type && ts.isTypeLiteralNode(type))
            for (const prop of type.members) {
              if (!ts.isPropertySignature(prop)) continue
              const key = prop.name.getText()
              const raw = prop.type?.getText() ?? "unknown"
              const expanded = aliases.get(raw)
              const value = defaults.get(key)
              props.push({
                name: key,
                type: expanded?.includes('"') ? expanded : raw,
                required: !prop.questionToken,
                initial: value === "undefined" ? undefined : value
              })
            }
          if (macro === "defineEmits" && type && ts.isTypeLiteralNode(type))
            events.push(...type.members.map((m) => m.getText()))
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
        }
        ts.forEachChild(node, visit)
      }
      visit(ast)
      const slots = [
        ...new Set(
          [...file.matchAll(/<slot(?=\s|\/|>)([^>]*)>/g)].map(
            (m) => m[1].match(/name="([^"]+)"/)?.[1] ?? "default"
          )
        )
      ]
      if (name === "UiButton") slots.push("default", "icon-left", "icon-right")
      const key = name.replace(/^Ui/, "")
      const group = path.split("/")[2]
      return {
        name,
        group,
        props,
        slots,
        events,
        parts:
          parts
            .get(key)
            ?.replaceAll('"', "")
            .split(/\s*\|\s*/) ?? []
      }
    })
    .sort((a, b) => a.name.localeCompare(b.name))
}
const id = "virtual:pure-catalog"
export const catalogPlugin = (): Plugin => ({
  name: "pure-catalog",
  resolveId(name) {
    if (name === id) return "\0" + id
  },
  load(name) {
    if (name === "\0" + id) return "export default " + JSON.stringify(buildCatalog())
  },
  handleHotUpdate(ctx) {
    if (!ctx.file.replaceAll("\\", "/").startsWith(root.replaceAll("\\", "/") + "/")) return
    const mod = ctx.server.moduleGraph.getModuleById("\0" + id)
    if (mod) return [...ctx.modules, mod]
  }
})
