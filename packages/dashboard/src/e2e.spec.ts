import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { fileURLToPath } from "node:url";

import { chromiumBrowser, watchedPage } from "@queuert/browser-testing/fixtures";
import { createClient, createInProcessStateAdapter } from "queuert";
import { createServer as createViteServer } from "vite";
import { afterAll, it as baseIt, expect, vi } from "vitest";

import {
  createIdGenerator,
  healthDefinitions,
  jobTypes,
  populateScenarios,
} from "../../../examples/observability/dashboard/src/scenarios.ts";
import { createDashboard } from "./api/dashboard.ts";

vi.setConfig({ testTimeout: 10_000 });

const generateId = createIdGenerator(1);
const stateAdapter = createInProcessStateAdapter({
  generateJobId: generateId,
  generateWorkerId: generateId,
});
const client = createClient({ stateAdapter, jobTypes });
const { orderChain, importChain, failingChain, liveWorkerId } = await populateScenarios({
  client,
  stateAdapter,
  withTransaction: (fn) => stateAdapter.withTransaction((ctx) => fn(ctx)),
});
const dashboard = createDashboard({ client, healthDefinitions });

const vite = await createViteServer({
  configFile: fileURLToPath(new URL("../vite.config.ts", import.meta.url)),
  base: "/",
  appType: "spa",
  logLevel: "error",
  server: { middlewareMode: true, hmr: false, warmup: { clientFiles: ["./index.tsx"] } },
  plugins: [
    {
      name: "queuert-e2e-base-href",
      transformIndexHtml: (html) => html.replace("<head>", '<head><base href="/" />'),
    },
  ],
});
const server = createServer((request, response) => {
  if (!request.url?.startsWith("/api/")) {
    vite.middlewares(request, response);
    return;
  }
  const headers = new Headers();
  for (const [name, value] of Object.entries(request.headers)) {
    if (typeof value === "string") headers.set(name, value);
  }
  const chunks: Buffer[] = [];
  request.on("data", (chunk: Buffer) => chunks.push(chunk));
  request.on("end", () => {
    const hasBody = request.method !== "GET" && request.method !== "HEAD";
    void Promise.resolve(
      dashboard.fetch(
        new Request(`http://127.0.0.1${request.url}`, {
          method: request.method,
          headers,
          body: hasBody ? new Uint8Array(Buffer.concat(chunks)) : undefined,
        }),
      ),
    ).then(async (fetched) => {
      response.writeHead(fetched.status, Object.fromEntries(fetched.headers));
      for await (const chunk of fetched.body ?? []) response.write(chunk);
      response.end();
    });
  });
});
await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
const origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

afterAll(async () => {
  server.closeAllConnections();
  await new Promise((resolve) => server.close(resolve));
  await vite.close();
});

const it = baseIt
  .extend("browser", { scope: "file" }, chromiumBrowser)
  .extend("watched", watchedPage);

it.for([
  ["overview", "/", "Chains"],
  ["chain types", "/chains/types", "order:validate"],
  ["job types", "/jobs/types", "order:process"],
  ["chain list", "/chains?typeName=order%3Avalidate", "order:validate"],
  ["chain detail", `/chains/${importChain.id}`, importChain.id],
  ["job list", "/jobs?typeName=order%3Aprocess", "order:process"],
  ["job detail", `/jobs/${failingChain.id}`, failingChain.id],
  ["worker list", "/workers", liveWorkerId.slice(0, 8)],
  ["worker detail", `/workers/${liveWorkerId}`, liveWorkerId],
  ["find", `/find?ids=${orderChain.id},${liveWorkerId}`, "1 workers"],
])("renders the %s page", async ([, path, text], { watched: { page, problems } }) => {
  await page.goto(origin + path);

  await expect.poll(async () => page.locator("main").textContent()).toContain(text);
  await page.waitForLoadState("networkidle");
  expect(problems).toEqual([]);
});

it("moves between pages from the top bar", async ({ watched: { page, problems } }) => {
  await page.goto(origin + "/");
  const navigation = page.getByRole("navigation", { name: "Main" }).filter({ visible: true });

  for (const [name, path] of [
    ["Jobs", "/jobs/types"],
    ["Workers", "/workers"],
    ["Chains", "/chains/types"],
  ]) {
    await navigation.getByRole("link", { name }).click();
    await page.waitForURL(origin + path);
  }
  await page.waitForLoadState("networkidle");
  expect(problems).toEqual([]);
});

it("opens a worker found from the search bar", async ({ watched: { page, problems } }) => {
  await page.goto(origin + "/");

  await page.getByRole("button", { name: "Find by ID or type" }).filter({ visible: true }).click();
  await page.getByRole("dialog").getByRole("textbox").fill(liveWorkerId);
  await page.keyboard.press("Enter");

  await page.waitForURL(`${origin}/workers/${liveWorkerId}`);
  await page.waitForLoadState("networkidle");
  expect(problems).toEqual([]);
});

it("asks whether an ID means the chain or its first job", async ({
  watched: { page, problems },
}) => {
  await page.goto(origin + "/");
  await expect.poll(async () => page.locator("main").textContent()).toContain("Chains");

  await page.keyboard.press("ControlOrMeta+k");
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("textbox").fill(importChain.id);
  await page.keyboard.press("Enter");
  await dialog.getByText("This ID is both a chain and its job #1. Choose one:").waitFor();
  await dialog.getByRole("listbox", { name: "Matching items" }).getByRole("option").first().click();

  await page.waitForURL(new RegExp(`/(chains|jobs)/${importChain.id}$`));
  await page.waitForLoadState("networkidle");
  expect(problems).toEqual([]);
});

it("opens the type a typed name matches", async ({ watched: { page, problems } }) => {
  await page.goto(origin + "/");

  await page.getByRole("button", { name: "Find by ID or type" }).filter({ visible: true }).click();
  await page.getByRole("dialog").getByRole("textbox").fill("order:valid");
  await page.getByRole("listbox", { name: "Matching types" }).waitFor();
  await page.keyboard.press("Enter");

  await page.waitForURL(/typeName=order%3Avalidate$/);
  await page.waitForLoadState("networkidle");
  expect(problems).toEqual([]);
});

it("navigates from the mobile menu", async ({ watched: { page, problems } }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(origin + "/");

  await page.getByRole("button", { name: "Menu" }).click();
  await page.getByRole("dialog").getByRole("link", { name: "Workers" }).click();

  await page.waitForURL(origin + "/workers");
  await page.waitForLoadState("networkidle");
  expect(problems).toEqual([]);
});
