import type { JSX } from "@solidjs/web";

export type InstallOption = {
  /** The option's label, also its value in the synced `state` / `notify` tab store. */
  label: string;
  /** Packages added to the install command; already-listed packages are not repeated. */
  packages: string[];
  note: () => JSX.Element;
  /** What is experimental (the package, or the part of it), when the option is experimental. */
  experimental?: () => JSX.Element;
};

const redisNotify: InstallOption = {
  label: "Redis",
  packages: ["@queuert/redis"],
  note: () => (
    <>
      Uses Redis pub/sub. Requires Redis 6+. See{" "}
      <a href="/queuert/integrations/notify-adapters/redis/">Redis notify adapter</a>.
    </>
  ),
};

const noNotify: InstallOption = {
  label: "None",
  packages: [],
  note: () => (
    <>
      No extra packages or infrastructure required. The client wakes its own worker runners in
      memory, and workers in other processes poll the database on a configurable interval. See{" "}
      <a href="/queuert/integrations/notify-adapters/#default">Without a notify adapter</a>.
    </>
  ),
};

export const stateInstallOptions: (InstallOption & { notify: InstallOption[] })[] = [
  {
    label: "PostgreSQL",
    packages: ["@queuert/postgres"],
    note: () => (
      <>
        Supports horizontal scaling and all Queuert features. Requires PostgreSQL 14+. See{" "}
        <a href="/queuert/integrations/state-adapters/postgres/">PostgreSQL state adapter</a>.
      </>
    ),
    notify: [
      {
        label: "PostgreSQL LISTEN/NOTIFY",
        packages: ["@queuert/postgres"],
        note: () => (
          <>
            Uses PostgreSQL's built-in <code>LISTEN</code>/<code>NOTIFY</code>. No additional
            infrastructure beyond your existing PostgreSQL database — already included in{" "}
            <code>@queuert/postgres</code>. See{" "}
            <a href="/queuert/integrations/notify-adapters/postgres/">PostgreSQL notify adapter</a>.
          </>
        ),
      },
      redisNotify,
      noNotify,
    ],
  },
  {
    label: "SQLite",
    packages: ["@queuert/sqlite"],
    note: () => (
      <>
        Suitable for local development, CLI tools, and embedded applications. Requires SQLite 3.42+.
        See <a href="/queuert/integrations/state-adapters/sqlite/">SQLite state adapter</a>.
      </>
    ),
    notify: [
      {
        label: "IPC",
        packages: ["@queuert/ipc"],
        experimental: () => <code>@queuert/ipc</code>,
        note: () => (
          <>
            For processes on one host, such as workers sharing a SQLite database file through a{" "}
            <a href="/queuert/integrations/state-adapters/sqlite/#synchronous-providers">
              synchronous provider
            </a>
            . No server to run. See{" "}
            <a href="/queuert/integrations/notify-adapters/ipc/">IPC notify adapter</a>.
          </>
        ),
      },
      {
        label: "None",
        packages: [],
        note: () => (
          <>
            No extra packages required. The client wakes its own worker runners in memory, so one
            process needs nothing more; workers in other processes poll the database on a
            configurable interval. See{" "}
            <a href="/queuert/integrations/notify-adapters/#default">Without a notify adapter</a>.
          </>
        ),
      },
    ],
  },
];

export const extraInstallOptions = [
  {
    label: "Dashboard",
    packages: ["@queuert/dashboard"],
    note: "Embeddable web UI for job observation",
  },
  {
    label: "OpenTelemetry",
    packages: ["@queuert/otel"],
    note: "OpenTelemetry metrics and tracing",
  },
];

export const packageManagers = [
  { label: "npm", install: "npm install" },
  { label: "pnpm", install: "pnpm add" },
  { label: "yarn", install: "yarn add" },
];

/** The one command that installs `queuert` and every picked package, each named once. */
export const installCommand = (install: string, packages: string[]) =>
  `${install} ${[...new Set(["queuert", ...packages])].join(" ")}`;
