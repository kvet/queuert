import { createRouter } from "@solidjs/router";
import { renderToString } from "@solidjs/web";
import { describe, expect, it, vi } from "vitest";

import { TopBar } from "./TopBar.tsx";

vi.mock("./Sidebar.tsx", () => ({ SectionNav: () => null }));

describe("TopBar", () => {
  const Router = createRouter({ base: "/queuert", routes: [{ path: "*" }] });
  const html = renderToString(() => <Router url="/queuert/guides/">{() => <TopBar />}</Router>);

  it("prerenders the menu button as a closed dialog trigger", () => {
    const trigger = /<button[^>]*aria-label="Menu"[^>]*>/.exec(html)?.[0] ?? "";
    expect(trigger).toContain('aria-haspopup="dialog"');
    expect(trigger).toContain('aria-expanded="false"');
  });

  it("leaves the closed drawer out of the prerendered page", () => {
    expect(html).not.toContain('role="dialog"');
    expect(html).not.toContain('role="tablist"');
  });
});
