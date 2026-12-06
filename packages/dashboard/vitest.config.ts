import { syncAsyncCompiler } from "@queuert/sync-async/plugin";
import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [syncAsyncCompiler({ exclude: /\.spec(-helper)?\.ts$/ })],
  test: { exclude: [...configDefaults.exclude, "**/*.browser.spec.tsx"] },
});
