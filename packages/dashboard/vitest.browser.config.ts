import solidPlugin from "@solidjs/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [solidPlugin(), tailwindcss()],
  define: { __DASHBOARD_VERSION__: JSON.stringify("test") },
  test: {
    name: "dashboard-browser",
    include: ["src/**/*.browser.spec.tsx"],
    browser: {
      enabled: true,
      headless: true,
      provider: playwright(),
      instances: [{ browser: "chromium", viewport: { width: 1320, height: 1000 } }],
    },
  },
});
