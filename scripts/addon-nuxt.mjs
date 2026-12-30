import { chromium } from "@playwright/test"
import assert from "node:assert/strict"
import { execFileSync, spawn } from "node:child_process"
import { mkdirSync, readdirSync, writeFileSync } from "node:fs"
import { createServer } from "node:net"
import { join } from "node:path"
import { setTimeout as delay } from "node:timers/promises"
import { folder } from "./addon-fixtures.mjs"

export const checkNuxt = async (dir, report, selected) => {
  const pages = join(dir, "app/pages")
  mkdirSync(pages, { recursive: true })
  const name = selected.length ? "routes" : "core"
  writeFileSync(
    join(dir, "nuxt.config.ts"),
    `import tailwind from "@tailwindcss/vite"
 export default defineNuxtConfig({
 compatibilityDate:"2025-01-01",
 modules:["tact-ui/nuxt"],css:["~/entry.css"],
 vite:{plugins:[tailwind()]},devtools:{enabled:false},
 telemetry:false
 })`
  )
  writeFileSync(
    join(dir, "app/entry.css"),
    [
      '@import "tailwindcss" source(none);',
      '@import "tact-ui/theme.css";',
      ...selected.map((a) => '@import "' + a.style + '";')
    ].join("\n")
  )
  writeFileSync(
    join(pages, "index.vue"),
    `<script setup>
 const count=ref(0)
 </script>
 <template><TactProvider><TactButton @click="count++">Action {{count}}</TactButton>${selected.map((a) => '<NuxtLink no-prefetch to="/' + folder(a.id) + '">' + a.id + "</NuxtLink>").join("")}</TactProvider></template>`
  )
  for (const a of selected) {
    writeFileSync(
      join(pages, folder(a.id) + ".vue"),
      '<script setup>import * as kit from "' +
        a.pkg +
        '"\nconst names=Object.keys(kit)</script><template><div data-addon>' +
        a.id +
        ' {{ names.join(",") }}</div></template>'
    )
  }
  execFileSync("pnpm", ["exec", "nuxt", "build"], {
    cwd: dir,
    stdio: "inherit",
    shell: process.platform === "win32",
    env: { ...process.env, NUXT_TELEMETRY_DISABLED: "1", CI: "true" }
  })
  const server = createServer()
  await new Promise((done) => server.listen(0, "127.0.0.1", done))
  const port = String(server.address().port)
  await new Promise((done) => server.close(done))
  const child = spawn(process.execPath, [".output/server/index.mjs"], {
    cwd: dir,
    env: { ...process.env, HOST: "127.0.0.1", PORT: port },
    stdio: "inherit"
  })
  let browser
  try {
    const url = "http://127.0.0.1:" + port
    let html
    for (let i = 0; i < 100; i++) {
      try {
        html = await (await fetch(url, { signal: AbortSignal.timeout(90000) })).text()
        break
      } catch (error) {
        if (error.name === "TimeoutError" || child.exitCode !== null) throw error
        await delay(100)
      }
    }
    assert(html?.includes("Action 0"), "Nuxt SSR failed")
    browser = await chromium.launch()
    const page = await browser.newPage()
    page.setDefaultTimeout(30000)
    const errors = []
    const requests = []
    page.on("pageerror", (err) => errors.push(err.message))
    page.on("console", (msg) => {
      if (/hydration/i.test(msg.text())) errors.push(msg.text())
    })
    page.on("request", (r) => requests.push(r.url().replace(url, "")))
    await page.goto(url, { waitUntil: "networkidle" })
    await page.getByRole("button").click()
    await page.getByText("Action 1").waitFor()
    const initial = [...requests]
    for (const a of selected) {
      const path = "/" + folder(a.id)
      console.log("Nuxt SSR", path)
      const response = await fetch(url + path, { signal: AbortSignal.timeout(90000) })
      assert(response.ok && (await response.text()).includes("data-addon"), "SSR " + a.id)
      const start = requests.length
      await page.locator('a[href="' + path + '"]').click()
      await page.locator("[data-addon]").waitFor()
      assert(
        requests.slice(start).some((path) => path.includes(".js") && !initial.includes(path)),
        "Expected lazy JS for " + a.id
      )
      await page.goBack()
      await page.getByRole("button").waitFor()
    }
    assert.deepEqual(errors, [])
    const files = readdirSync(join(dir, ".output/public"), { recursive: true })
    writeFileSync(
      join(report, "nuxt-" + name + ".json"),
      JSON.stringify({ initial, requests, files, html }, null, 2)
    )
  } finally {
    child.kill()
    await browser?.close()
  }
}
