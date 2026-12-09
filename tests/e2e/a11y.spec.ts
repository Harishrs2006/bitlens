import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const FIRST = "f4184fc596403b9d638783cf57adfe4c75c605f6356fbc91338530e9831e9e16";
const PIZZA = "a1075db55d416d3ca199f55b6084e2115b9345e16c5cf302fc80e9d5fbf5d48d";

for (const [name, url] of [
  ["landing", "/"],
  ["learn", "/learn"],
  ["transaction", `/tx/${FIRST}`],
  ["transaction (advanced, selected)", `/tx/${FIRST}?sel=out:1&mode=advanced`],
  ["large transaction", `/tx/${PIZZA}`],
  ["error state", `/tx/${"0".repeat(64)}`],
] as const) {
  test(`no WCAG A/AA violations: ${name}`, async ({ page }) => {
    await page.goto(url);
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(600); // let entrance animations settle so contrast is measured on final colours
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.length} nodes, e.g. ${v.nodes[0]?.html.slice(0, 120)}`)).toEqual([]);
  });
}

test("diagram is fully keyboard operable", async ({ page, isMobile }) => {
  test.skip(isMobile, "keyboard flow is desktop-only");
  await page.goto(`/tx/${FIRST}`);
  await expect(page.getByText("10 confirmations").first()).toBeVisible(); // server-rendered, possibly not hydrated yet
  const node = page.getByRole("button", { name: /Output 1.*40.0/ });
  // Retry until React has hydrated and attached the key handler (what a real user would experience).
  await expect(async () => {
    await node.evaluate((el) => (el as SVGElement).focus()); // Playwright focus() does not support SVG elements
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { name: "Output #1" })).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 10_000 });
});
