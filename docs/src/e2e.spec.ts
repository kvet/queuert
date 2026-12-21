import { fileURLToPath } from "node:url";

import { chromiumBrowser, watchedPage } from "@queuert/browser-testing/fixtures";
import { createServer } from "vite";
import { afterAll, it as baseIt, expect, vi } from "vitest";

vi.setConfig({ testTimeout: 10_000 });

const docsDirectory = fileURLToPath(new URL("../", import.meta.url));
const vite = await createServer({
  configFile: `${docsDirectory}vite.config.ts`,
  root: docsDirectory,
  logLevel: "error",
  server: { host: "127.0.0.1", port: 0, hmr: false },
});
await vite.listen();
const origin = vite.resolvedUrls!.local[0];

afterAll(async () => {
  await vite.close();
});

const it = baseIt
  .extend("browser", { scope: "file" }, chromiumBrowser)
  .extend("watched", watchedPage);

it.for([
  ["", "Durable job chains"],
  ["learn/", "Learn"],
  ["learn/first-chain/", "first chain"],
  ["guides/", "Guides"],
  ["guides/deduplication/", "Deduplication"],
  ["how-it-works/chain-model/", "Chain"],
  ["integrations/", "Integrations"],
  ["integrations/state-adapters/postgres/", "PostgreSQL"],
  ["api/", "API"],
  ["comparison/bullmq/", "BullMQ"],
  ["benchmarks/processing-capacity/", "Processing capacity"],
  ["blog/", "Blog"],
])("renders /%s", async ([path, text], { watched: { page, problems } }) => {
  await page.goto(origin + path);

  await expect.poll(async () => page.locator("main").textContent()).toContain(text);
  await page.waitForLoadState("networkidle");
  expect(problems).toEqual([]);
});

it("leaves the landing page while its first chain plays", async ({
  watched: { page, problems },
}) => {
  await page.goto(origin);
  await page.getByRole("button", { name: "Run" }).click();
  await page.getByRole("button", { name: "Running…" }).waitFor();

  await page
    .getByRole("navigation", { name: "Sections" })
    .filter({ visible: true })
    .getByRole("link", { name: "Guides" })
    .click();

  await page.waitForURL(origin + "guides/");
  await page.waitForLoadState("networkidle");
  expect(problems).toEqual([]);
});

it("opens a page from search", async ({ watched: { page, problems } }) => {
  await page.goto(origin);

  await page.getByRole("button", { name: "Search docs" }).click();
  await page.getByPlaceholder("Search docs, guides and API…").fill("deduplication");
  await page.getByRole("option").first().waitFor();
  await page.keyboard.press("Enter");

  await page.waitForURL(/\/guides\/deduplication\//);
  await page.waitForLoadState("networkidle");
  expect(problems).toEqual([]);
});

it("switches the tabs of a code sample", async ({ watched: { page, problems } }) => {
  await page.goto(origin + "integrations/logging/");
  const tabs = page.locator('main [role="tablist"]:not(.sr-only)').first().getByRole("tab");
  await tabs.first().waitFor();

  for (const tab of await tabs.all()) {
    await tab.click();
    await expect.poll(async () => tab.getAttribute("aria-selected")).toBe("true");
  }
  expect(problems).toEqual([]);
});

it("edits the tutorial code", async ({ watched: { page, problems } }) => {
  await page.goto(origin + "learn/first-chain/");
  const editor = page.locator(".cm-content").first();
  await editor.click();

  await page.keyboard.press("ControlOrMeta+End");
  await page.keyboard.type("\nconst edited = true;");

  await expect.poll(async () => editor.innerText()).toContain("const edited = true;");
  expect(problems).toEqual([]);
});

it("shows the dashboard demo", async ({ watched: { page, problems } }) => {
  await page.goto(origin + "integrations/dashboard/");

  await expect
    .poll(async () => page.locator("iframe").first().contentFrame().locator("main").textContent(), {
      timeout: 8_000,
    })
    .toContain("Chains");
  expect(problems).toEqual([]);
});

it("navigates from the mobile menu", async ({ watched: { page, problems } }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(origin + "learn/");

  await page.getByRole("button", { name: "Menu" }).click();
  const menu = page.getByRole("dialog");
  await menu.getByRole("tab", { name: "Guides" }).click();
  await menu.getByRole("link", { name: "Deduplication" }).click();

  await page.waitForURL(origin + "guides/deduplication/");
  await page.waitForLoadState("networkidle");
  expect(problems).toEqual([]);
});
