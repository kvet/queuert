# @queuert/browser-testing

Vitest fixtures for the end-to-end specs of the dashboard (`packages/dashboard/src/e2e.spec.ts`) and the docs site (`docs/src/e2e.spec.ts`), which drive each app's vite dev server in headless Chromium through Playwright. Kept apart from `@queuert/helpers` so Playwright stays out of the packages that only need runtime and test helpers.

- `chromiumBrowser` launches one Chromium for a spec file.
- `watchedPage` opens a page in a fresh context and collects its problems: console errors, the Solid development warnings that mean a bug (`REACTIVE_WRITE_IN_OWNED_SCOPE`, `RUN_WITH_DISPOSED_OWNER`), uncaught errors, failed requests and error responses from the local server. Solid's advisory warnings, such as `STRICT_READ_UNTRACKED`, are not problems.

Install the browser once with `pnpm --filter @queuert/browser-testing exec playwright install chromium-headless-shell`.
