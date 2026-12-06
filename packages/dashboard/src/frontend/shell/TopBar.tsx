import { Popover } from "@kobalte/core/popover";
import {
  CloseIcon,
  DocsIcon,
  LogoIcon,
  MenuIcon,
  RefreshIcon,
  SearchIcon,
  ThemeToggle,
  TopBarFrame,
  TopBarNavLink,
  iconButtonClass as iconButton,
} from "@queuert/ui/components";
import { useLocation } from "@solidjs/router";
import { For, Show, createSignal, onSettled } from "solid-js";

import { appHref, toLocalPath } from "../base.ts";
import { autoRefresh, manualRefresh } from "../state/refresh.ts";
import { theme } from "../state/theme.ts";
import { openFind } from "./FindDialog.tsx";

const isMac = (): boolean => /Mac|iPhone|iPad/.test(navigator.userAgent);

const DOCS_URL = "https://kvet.github.io/queuert/";

const navItems = [
  { href: "/chains/types", label: "Chains", match: (path: string) => path.startsWith("/chains") },
  { href: "/jobs/types", label: "Jobs", match: (path: string) => path.startsWith("/jobs") },
  { href: "/workers", label: "Workers", match: (path: string) => path.startsWith("/workers") },
];

export const TopBar = () => {
  const location = useLocation();
  const [menuOpen, setMenuOpen] = createSignal(false);

  onSettled(() => {
    const wide = window.matchMedia("(min-width: 40rem)");
    const closeWhenWide = () => {
      if (wide.matches) setMenuOpen(false);
    };
    wide.addEventListener("change", closeWhenWide);
    return () => {
      wide.removeEventListener("change", closeWhenWide);
    };
  });
  const localPath = () => toLocalPath(location.pathname);
  const shortcut = () => (isMac() ? "⌘K" : "Ctrl K");

  return (
    <TopBarFrame>
      <Popover
        open={menuOpen()}
        onOpenChange={setMenuOpen}
        placement="bottom-start"
        gutter={0}
        overflowPadding={0}
        sameWidth
        getAnchorRect={(anchor) => anchor?.closest("header")?.getBoundingClientRect()}
      >
        <Popover.Trigger class={[iconButton, "-ml-1 sm:hidden"]} aria-label="Menu">
          <Show when={menuOpen()} fallback={<MenuIcon />}>
            <CloseIcon />
          </Show>
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content class="z-40 border-b border-border bg-bg px-4 py-2 outline-none sm:hidden">
            <nav class="flex flex-col gap-1" aria-label="Main">
              <For each={navItems}>
                {(item) => (
                  <a
                    href={appHref(item.href)}
                    class={[
                      "rounded-xs px-2.5 py-1.5 text-sm hover:bg-surface-2",
                      item.match(localPath())
                        ? "bg-surface-2 font-medium text-fg"
                        : "text-fg-muted",
                    ]}
                    aria-current={item.match(localPath()) ? "page" : undefined}
                    onClick={() => setMenuOpen(false)}
                  >
                    {item.label}
                  </a>
                )}
              </For>
              <a
                href={DOCS_URL}
                target="_blank"
                rel="noopener"
                class="rounded-xs px-2.5 py-1.5 text-sm text-fg-muted hover:bg-surface-2"
              >
                Documentation
              </a>
            </nav>
          </Popover.Content>
        </Popover.Portal>
      </Popover>
      <a href={appHref("/")} class="flex items-center gap-2 pr-1 font-mono font-semibold">
        <LogoIcon size={20} class="text-brand" />
        <span>Queuert</span>
      </a>
      <a
        href={`${DOCS_URL}changelog/`}
        target="_blank"
        rel="noopener"
        class="inline-block rounded-xs border border-border px-1.5 py-px font-mono text-[11px] text-fg-muted hover:border-border-strong hover:text-fg"
        title="@queuert/dashboard version: release notes (opens in a new tab)"
      >
        v{__DASHBOARD_VERSION__}
      </a>
      <nav class="ml-4 hidden items-center gap-0.5 sm:flex" aria-label="Main">
        <For each={navItems}>
          {(item) => (
            <TopBarNavLink href={appHref(item.href)} active={item.match(localPath())}>
              {item.label}
            </TopBarNavLink>
          )}
        </For>
      </nav>
      <span class="flex-1" />
      <button
        type="button"
        class="hidden h-8 w-64 items-center gap-2 rounded-xs border border-border bg-surface px-2.5 text-left text-sm text-fg-subtle hover:border-border-strong hover:text-fg-muted lg:flex"
        onClick={openFind}
      >
        <SearchIcon size={14} />
        <span class="flex-1 truncate">Find by ID or type…</span>
        <kbd class="rounded-xs border border-border px-1 text-[11px] text-fg-subtle">
          {shortcut()}
        </kbd>
      </button>
      <button
        type="button"
        class={[iconButton, "lg:hidden"]}
        aria-label="Find by ID or type"
        onClick={openFind}
      >
        <SearchIcon />
      </button>
      <button
        type="button"
        class="inline-flex h-8 items-center gap-1.5 rounded-xs px-2 text-xs text-fg-muted hover:bg-surface-2 hover:text-fg aria-pressed:text-fg"
        aria-label={`Auto-refresh every ${autoRefresh.intervalMs / 1000} s`}
        aria-pressed={autoRefresh.enabled() ? "true" : "false"}
        title={`Auto-refresh every ${autoRefresh.intervalMs / 1000} s: ${autoRefresh.enabled() ? "on (click to pause)" : "paused (click to resume)"}`}
        onClick={() => {
          autoRefresh.setEnabled(!autoRefresh.enabled());
        }}
      >
        <span
          class={[
            "size-2 rounded-full",
            autoRefresh.enabled() ? "bg-status-running-dot" : "border border-fg-subtle",
          ]}
          aria-hidden="true"
        />
        <span class="hidden sm:inline">Auto-refresh</span>
      </button>
      <button
        type="button"
        class={iconButton}
        aria-label="Refresh data"
        title="Refresh data"
        aria-busy={manualRefresh.refreshing() ? "true" : "false"}
        disabled={manualRefresh.refreshing()}
        onClick={() => void manualRefresh.refresh()}
      >
        <RefreshIcon class={manualRefresh.refreshing() ? "animate-spin" : undefined} />
      </button>
      <ThemeToggle theme={theme} />
      <a
        href={DOCS_URL}
        target="_blank"
        rel="noopener"
        class="hidden size-8 items-center justify-center rounded-xs text-fg-muted hover:bg-surface-2 hover:text-fg sm:inline-flex"
        title="Documentation"
        aria-label="Documentation (opens in a new tab)"
      >
        <DocsIcon />
      </a>
    </TopBarFrame>
  );
};
