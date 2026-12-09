import { expect, test } from "@playwright/test";

const FIRST = "f4184fc596403b9d638783cf57adfe4c75c605f6356fbc91338530e9831e9e16";
const PIZZA = "a1075db55d416d3ca199f55b6084e2115b9345e16c5cf302fc80e9d5fbf5d48d";
const COINBASE = "b1fea52486ce0c62bb442b530a3f0132b826c74e473d1f2c220bfa78111c5082";
const alert = (p: import("@playwright/test").Page) => p.locator("[role=alert]:not(#__next-route-announcer__)");
const summary = (p: import("@playwright/test").Page) => p.locator("dl").first();
const MISSING = "0".repeat(64);

test("rejects an invalid TXID without navigating", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Bitcoin transaction ID").fill("not-a-txid");
  await page.getByRole("button", { name: "Analyze" }).click();
  await expect(alert(page)).toContainText("64 hexadecimal");
  await expect(page).toHaveURL("/");
});

test("analyzes a real transaction end to end", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Bitcoin transaction ID").fill(FIRST.toUpperCase());
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(`/tx/${FIRST}`);
  await expect(page.getByText("10 confirmations").first()).toBeVisible();
  await expect(summary(page)).toContainText("50.00000000 BTC");
  await expect(summary(page)).toContainText("0 sats");

  await page.getByRole("button", { name: /Output 1.*40.00000000 BTC/ }).click();
  await expect(page.getByRole("heading", { name: "Output #1" })).toBeVisible();

  await page.getByRole("tab", { name: "advanced" }).click();
  await expect(page.getByText("ScriptPubKey").first()).toBeVisible();
  await expect(page.getByRole("heading", { name: /Inputs \(1\)/ })).toBeVisible();
  await page.getByRole("button", { name: "Show normalized JSON" }).click();
  await expect(page.locator("pre")).toContainText(`"txid": "${FIRST}"`);
});

test("coinbase transaction is labelled and never shows a fee", async ({ page }) => {
  await page.goto(`/tx/${COINBASE}`);
  await expect(page.getByText("Coinbase", { exact: true })).toBeVisible();
  await expect(summary(page)).toContainText("n/a");
});

test("unknown transaction shows a clear error", async ({ page }) => {
  await page.goto(`/tx/${MISSING}`);
  await expect(alert(page)).toContainText("could not find that transaction");
});

test("malformed TXID in the URL is handled", async ({ page }) => {
  await page.goto("/tx/zzz");
  await expect(page.getByRole("heading", { name: /not a valid transaction ID/ })).toBeVisible();
});

test("large transaction groups inputs and stays usable", async ({ page }) => {
  await page.goto(`/tx/${PIZZA}`);
  await expect(page.getByRole("button", { name: /107 more inputs/ })).toBeVisible();
  await page.getByRole("tab", { name: "advanced" }).click();
  await expect(page.getByRole("heading", { name: /Inputs \(131\)/ })).toBeVisible();
});

test("layout never overflows the page horizontally", async ({ page }) => {
  for (const url of ["/", "/learn", `/tx/${FIRST}`, `/tx/${PIZZA}`]) {
    await page.goto(url);
    await page.waitForLoadState("networkidle");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, url).toBeLessThanOrEqual(0);
    // Scroll containers (diagram, tables) must themselves fit the viewport; only their content may scroll.
    const widest = await page.evaluate(() => Math.max(0, ...[...document.querySelectorAll(".overflow-auto,.overflow-x-auto")].map((el) => el.getBoundingClientRect().right)) - window.innerWidth);
    expect(widest, url + " scroll container").toBeLessThanOrEqual(1);
  }
});

test("security headers are set", async ({ request }) => {
  const r = await request.get("/");
  expect(r.headers()["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(r.headers()["x-content-type-options"]).toBe("nosniff");
});

test("selection and mode are shareable via the URL", async ({ page }) => {
  await page.goto(`/tx/${FIRST}?sel=out:1&mode=advanced`);
  await expect(page.getByRole("heading", { name: "Output #1" })).toBeVisible();
  await expect(page.getByRole("tab", { name: "advanced" })).toHaveAttribute("aria-selected", "true");
  await page.getByRole("button", { name: /Output 0.*10.00000000 BTC/ }).click();
  await expect(page).toHaveURL(/sel=out(:|%3A)0/);
  // A bogus selection falls back safely instead of breaking the page.
  await page.goto(`/tx/${FIRST}?sel=out:99`);
  await expect(page.getByRole("heading", { name: "Transaction", exact: true })).toBeVisible();
});

test("no console errors or hydration mismatches on any main page", async ({ page }) => {
  const problems: string[] = [];
  page.on("console", (m) => m.type() === "error" && problems.push(m.text()));
  page.on("pageerror", (e) => problems.push(String(e)));
  for (const url of ["/", `/tx/${FIRST}`, `/tx/${PIZZA}?mode=advanced`, `/tx/${COINBASE}`, `/tx/${MISSING}`, "/tx/zzz"]) {
    await page.goto(url);
    await page.waitForLoadState("networkidle");
  }
  // WebSocket to the real mempool.space may be blocked in CI; that is not an app error.
  expect(problems.filter((p) => !/WebSocket|mempool\.space|net::ERR/.test(p))).toEqual([]);
});

test("raw hex loads and is verified against the TXID in the browser", async ({ page }) => {
  await page.goto(`/tx/${FIRST}?mode=advanced`);
  const btn = page.getByRole("button", { name: "Load raw hex" });
  await expect(async () => {
    await btn.click();
    await expect(page.getByText(/Integrity check passed/)).toBeVisible({ timeout: 2000 });
  }).toPass({ timeout: 10_000 });
  await expect(page.locator("pre").first()).toContainText("0100000001");
});

test("script types are explained in plain English", async ({ page }) => {
  await page.goto(`/tx/${FIRST}?sel=out:1`);
  await expect(page.getByText(/Pay to Public Key/).first()).toBeVisible();
  await expect(page.getByText("Data source").first()).toBeVisible();
});

test("learn page works and is linked from the header", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Learn" }).click();
  await expect(page).toHaveURL("/learn");
  await expect(page.getByRole("heading", { level: 1, name: /How a Bitcoin transaction works/ })).toBeVisible();
});

test("social preview cards render as PNG for the site and for a transaction", async ({ request }) => {
  for (const url of ["/opengraph-image", `/tx/${FIRST}/opengraph-image`, `/tx/${MISSING}/opengraph-image`]) {
    const r = await request.get(url);
    expect(r.status(), url).toBe(200);
    expect(r.headers()["content-type"], url).toContain("image/png");
  }
});

test("pages declare Open Graph metadata", async ({ page }) => {
  await page.goto(`/tx/${FIRST}`);
  await expect(page.locator('meta[property="og:image"]')).toHaveCount(1);
});
