import { expect, test } from "@playwright/test"

test("Glass range tracks the pointer between five steps and stays centered during snap", async ({
  page
}) => {
  await page.setViewportSize({ width: 1080, height: 640 })
  await page.goto("/e2e.html?case=stepped-range&preset=glass")
  const root = page.locator(".ui-glass-range")
  const slider = root.getByRole("slider")
  const thumb = slider.locator(".ui-glass-thumb")
  await expect(thumb).toBeVisible()
  const position = () =>
    root.evaluate((el) => {
      const lens = el.querySelector(".ui-glass-thumb")!.getBoundingClientRect()
      const fill = el.querySelector("[data-ui-range-fill]")!.getBoundingClientRect()
      const center = lens.x + lens.width / 2
      return { center, error: Math.abs(center - fill.right) }
    })
  const rect = (await root.boundingBox())!
  const handle = (await slider.boundingBox())!
  const x = (fraction: number) => rect.x + handle.width / 2 + (rect.width - handle.width) * fraction
  const move = (fraction: number) => page.mouse.move(x(fraction), rect.y + rect.height / 2)
  await expect.poll(async () => Math.abs((await position()).center - x(0.4))).toBeLessThan(1)
  await move(0.4)
  await page.mouse.down()
  for (const fraction of [0, 0.12, 0.44, 0.47, 0.9, 1, 0.86]) {
    await move(fraction)
    const { center, error } = await position()
    expect(error).toBeLessThan(0.5)
    expect(Math.abs(center - x(fraction))).toBeLessThan(1.1)
  }
  await expect(slider).toHaveAttribute("aria-valuenow", "80")
  await page.mouse.up()
  await expect.poll(async () => Math.abs((await position()).center - x(0.8))).toBeLessThan(0.5)
  await slider.press("End")
  await expect.poll(async () => Math.abs((await position()).center - x(1))).toBeLessThan(0.5)
  expect((await position()).error).toBeLessThan(0.5)
})
