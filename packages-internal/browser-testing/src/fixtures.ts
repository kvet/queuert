import { type Browser, type Page, chromium } from "playwright";

export const chromiumBrowser = async (
  // oxlint-disable-next-line no-empty-pattern -- vitest fixtures must destructure their context
  {}: object,
  { onCleanup }: { onCleanup: (cleanup: () => Promise<void>) => void },
): Promise<Browser> => {
  const browser = await chromium.launch();
  onCleanup(async () => browser.close());
  return browser;
};

const solidBugDiagnostics = /\[(REACTIVE_WRITE_IN_OWNED_SCOPE|RUN_WITH_DISPOSED_OWNER)\]/;

export const watchedPage = async (
  { browser }: { browser: Browser },
  { onCleanup }: { onCleanup: (cleanup: () => Promise<void>) => void },
): Promise<{ page: Page; problems: string[] }> => {
  const context = await browser.newContext({
    viewport: { width: 1320, height: 1000 },
    permissions: ["clipboard-read", "clipboard-write"],
  });
  onCleanup(async () => context.close());
  const page = await context.newPage();
  const problems: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error" || solidBugDiagnostics.test(message.text())) {
      problems.push(`console.${message.type()}: ${message.text()}`);
    }
  });
  page.on("pageerror", (error) => {
    problems.push(`uncaught: ${error.message}`);
  });
  page.on("requestfailed", (request) => {
    const failure = request.failure()?.errorText ?? "";
    if (!failure.includes("ERR_ABORTED")) problems.push(`failed: ${request.url()} ${failure}`);
  });
  page.on("response", (response) => {
    if (response.status() >= 400 && new URL(response.url()).hostname === "127.0.0.1") {
      problems.push(`HTTP ${response.status()}: ${response.url()}`);
    }
  });
  return { page, problems };
};
