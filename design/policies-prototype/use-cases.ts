import {
  createClient,
  defineChainPolicies,
  defineJobTypes,
  typed,
  type ChainPolicies,
  type PolicyKey,
  type PolicyValue,
  type Schedule,
} from "./api.ts";

// ---------------------------------------------------------------------------------------------
// 1. Define policies: values; the key's type is marked with typed<T>()
// ---------------------------------------------------------------------------------------------

const policies = defineChainPolicies({
  // A webhook delivery seen before returns its chain: the key is the provider's event id.
  "webhook-event": {
    kind: "idempotency",
    key: typed<string>(),
    retentionMs: 7 * 24 * 60 * 60 * 1000,
  },
  // Webhooks of one tenant run under that tenant's limit.
  "per-tenant": { kind: "queue", mode: "wait", key: typed<string>() },
  // One CRM sync per user at a time; a create while one runs gets the running one back.
  "crm-sync": { kind: "queue", mode: "join", key: typed<string>() },
  // Outbound email paced per provider.
  "email-provider": { kind: "queue", mode: "wait", key: typed<"ses" | "postmark">() },
  // Shared by v1 and v2 of the payment chain.
  "payment-request": { kind: "idempotency", key: typed<string>(), retentionMs: "forever" },
  "per-payment": { kind: "queue", mode: "wait", key: typed<string>() },
  // One global queue: no key.
  "heavy-exports": { kind: "queue", mode: "wait" },
  // Edits to a workspace reindex it once they settle for 5 s.
  "reindex-workspace": { kind: "queue", mode: "debounce", key: typed<string>(), delayMs: 5_000 },
  // At most three price-drop alerts per user per hour.
  "price-alert": {
    kind: "queue",
    mode: "throttle",
    key: typed<string>(),
    windowMs: 60 * 60 * 1000,
    limit: 3,
  },
  // A cluster shared by every tenant, limited in CPUs and GB of memory.
  compute: { kind: "queue", mode: "wait", key: typed<string>(), limits: ["cpu", "ramGb"] },
});

// ---------------------------------------------------------------------------------------------
// 1b. The same with an adapter, as createJobTypes has: schemas stand where typed<T>() stands and
// validate keys at run time
// ---------------------------------------------------------------------------------------------

/** Stands in for a zod schema. */
type Schema<T> = { parse: (value: unknown) => T };
declare const z: {
  string: () => Schema<string>;
  enum: <const T extends string[]>(values: T) => Schema<T[number]>;
};

/** What a zod adapter would export: createChainPolicies with `validateKey` from the schemas. */
declare function createZodChainPolicies<
  const T extends Record<string, PolicyValue<Schema<PolicyKey>>>,
>(
  policies: T,
): ChainPolicies<{
  [N in keyof T]: T[N] extends { key: Schema<infer K> } ? Omit<T[N], "key"> & { key: K } : T[N];
}>;

const zodPolicies = createZodChainPolicies({
  "webhook-event": { kind: "idempotency", key: z.string(), retentionMs: 7 * 24 * 60 * 60 * 1000 },
  "email-provider": {
    kind: "queue",
    mode: "wait",
    key: z.enum(["ses", "postmark"]),
  },
});
zodPolicies satisfies ChainPolicies<{
  "webhook-event": { kind: "idempotency"; key: string };
  "email-provider": { kind: "queue"; mode: "wait"; key: "ses" | "postmark" };
}>;

// ---------------------------------------------------------------------------------------------
// 2. Attach them to chain types by name, next to input: the same mechanics
// ---------------------------------------------------------------------------------------------

const jobTypes = defineJobTypes({
  "handle-webhook": {
    entry: true,
    input: typed<{ tenantId: string; eventId: string; payload: unknown }>(),
    idempotency: "webhook-event",
    queue: "per-tenant",
  },
  // Two chain types share one queue: a running import blocks a sync for the same user and back.
  "sync-to-crm": { entry: true, input: typed<{ userId: string }>(), queue: "crm-sync" },
  "import-from-crm": {
    entry: true,
    input: typed<{ userId: string; since: string }>(),
    queue: "crm-sync",
  },
  "send-email": {
    entry: true,
    input: typed<{ to: string; provider: "ses" | "postmark"; body: string }>(),
    queue: "email-provider",
  },
  "export-workspace": {
    entry: true,
    input: typed<{ workspaceId: string }>(),
    queue: "heavy-exports",
  },
  // Recurring chain types: the chain type decides, nothing shared.
  "build-report": { entry: true, input: typed<{ day: "yesterday" }>(), recurrence: true },
  "send-digest": {
    entry: true,
    input: typed<{ userId: string; frequency: "daily" | "weekly" }>(),
    // A digest missed while the previous one ran is sent once, right after it.
    recurrence: { key: typed<string>(), overlap: "bufferOne" },
  },
  // Migrating a processing to a new chain type: v2 references the same policies as v1, so a
  // delivery v1 already handled is not handled again by v2, and the two never run at once for a
  // payment.
  "charge-payment": {
    entry: true,
    input: typed<{ paymentId: string; amount: number }>(),
    idempotency: "payment-request",
    queue: "per-payment",
  },
  "charge-payment-v2": {
    entry: true,
    input: typed<{ paymentId: string; amountMinor: number; currency: string }>(),
    idempotency: "payment-request",
    queue: "per-payment",
  },
  // Two chain types on the compute cluster: each chain's cost decides what fits.
  "render-video": {
    entry: true,
    input: typed<{ tenantId: string; videoId: string; resolution: "1080p" | "4k" }>(),
    queue: "compute",
  },
  "transcribe-audio": {
    entry: true,
    input: typed<{ tenantId: string; audioId: string }>(),
    queue: "compute",
  },
  "reindex-search": {
    entry: true,
    input: typed<{ workspaceId: string }>(),
    queue: "reindex-workspace",
  },
  "notify-price-drop": {
    entry: true,
    input: typed<{ userId: string; productId: string; price: number }>(),
    queue: "price-alert",
  },
  // No policies: as today.
  "resize-image": { entry: true, input: typed<{ url: string }>() },
});

// ---------------------------------------------------------------------------------------------
// 3. Pass both to the client
// ---------------------------------------------------------------------------------------------

// A billing slice brings its own policies and job types, and references the app's queue: references
// are checked on the merged definitions.
const billingPolicies = defineChainPolicies({
  "invoice-request": {
    kind: "idempotency",
    key: typed<`inv_${string}`>(),
    retentionMs: 30 * 24 * 60 * 60 * 1000,
  },
});
const billingJobTypes = defineJobTypes({
  "issue-invoice": {
    entry: true,
    input: typed<{ tenantId: string; invoiceId: string }>(),
    idempotency: "invoice-request",
    queue: "per-tenant",
  },
});

const client = createClient({
  jobTypes: [jobTypes, billingJobTypes],
  chainPolicies: [policies, billingPolicies],
});

// ---------------------------------------------------------------------------------------------
// 3b. Capacity, per environment: set at boot, stored, the same for every worker
// ---------------------------------------------------------------------------------------------

export async function setCapacity(env: Record<string, string | undefined>) {
  const cpus = Number(env.CLUSTER_CPUS ?? 100);
  await client.setQueueLimits({ policy: "per-tenant", limitPerKey: 2 });
  await client.setQueueLimits({ policy: "per-payment", limitPerKey: 1 });
  await client.setQueueLimits({ policy: "heavy-exports", limit: 1 });
  await client.setQueueLimits({
    policy: "email-provider",
    pacing: { limit: Number(env.SES_RATE ?? 14), windowMs: 1000 },
  });
  await client.setQueueLimits({
    policy: "compute",
    limit: { cpu: cpus, ramGb: Number(env.CLUSTER_RAM_GB ?? 100) },
    limitPerKey: { cpu: Math.ceil(cpus / 5), ramGb: 100 },
  });
  // A tenant on a bigger plan.
  await client.setQueueKeyLimit({ policy: "compute", key: "t1", limit: { cpu: 40, ramGb: 100 } });
}

// ---------------------------------------------------------------------------------------------
// 4. Create chains: an option per policy the chain type has, typed from the policy
// ---------------------------------------------------------------------------------------------

export async function useCases() {
  // Idempotency + wait queue. A retried delivery returns the first chain, `outcome: "existing"`.
  const webhook = await client.createChain({
    typeName: "handle-webhook",
    input: { tenantId: "t1", eventId: "evt_1", payload: {} },
    idempotency: { key: "evt_1" },
    queue: { key: "t1" },
  });
  // "seen": the first delivery's chain was deleted while its key is retained.
  if (webhook.outcome === "seen") {
    // @ts-expect-error no chain to read
    webhook.input;
  } else {
    webhook.input.eventId satisfies string;
  }

  // Join queue: may return the running chain, of either type on the shared queue.
  const sync = await client.createChain({
    typeName: "sync-to-crm",
    input: { userId: "u1" },
    queue: { key: "u1" },
  });
  if (sync.outcome === "existing") {
    sync.typeName satisfies "sync-to-crm" | "import-from-crm";
  } else {
    sync.typeName satisfies "sync-to-crm";
  }

  // v2 created for a request v1 already took: the v1 chain comes back.
  const payment = await client.createChain({
    typeName: "charge-payment-v2",
    input: { paymentId: "p1", amountMinor: 1000, currency: "EUR" },
    idempotency: { key: "r1" },
    queue: { key: "p1" },
  });
  if (payment.outcome === "existing") {
    payment.typeName satisfies "charge-payment" | "charge-payment-v2";
  }

  // A chain type of the billing slice, under its own idempotency policy and the app's queue.
  const invoice = await client.createChain({
    typeName: "issue-invoice",
    input: { tenantId: "t1", invoiceId: "i1" },
    idempotency: { key: "inv_i1" },
    queue: { key: "t1" },
  });
  invoice.outcome satisfies "created" | "existing" | "seen";

  // A recurring chain type created directly: a one-off run outside its series, such as a backfill.
  // It is not in the series' history, and may run next to the series' own occurrence.
  const backfill = await client.createChain({
    typeName: "build-report",
    input: { day: "yesterday" },
  });
  backfill.outcome satisfies "created";

  // Wait queue: always creates.
  const email = await client.createChain({
    typeName: "send-email",
    input: { to: "a@b.c", provider: "ses", body: "hi" },
    queue: { key: "ses" },
  });
  email.outcome satisfies "created";

  // Debounce: a burst of edits creates one chain; every create gets it back until it starts.
  const reindexes = await Promise.all(
    ["e1", "e2", "e3"].map(async () =>
      client.createChain({
        typeName: "reindex-search",
        input: { workspaceId: "w1" },
        queue: { key: "w1" },
      }),
    ),
  );
  reindexes.filter((reindex) => reindex.outcome === "created").length satisfies number;

  const reindexKey = await client.getQueueKey({ policy: "reindex-workspace", key: "w1" });
  reindexKey.until satisfies Date | undefined;

  // Throttle: past three alerts within the hour, a create gets the latest one back.
  const alert = await client.createChain({
    typeName: "notify-price-drop",
    input: { userId: "u1", productId: "p1", price: 9 },
    queue: { key: "u1" },
  });
  alert.input.price satisfies number;

  // A key-less queue: nothing to pass.
  await client.createChain({ typeName: "export-workspace", input: { workspaceId: "w1" } });

  // No policies: unchanged.
  const image = await client.createChain({ typeName: "resize-image", input: { url: "x" } });
  image.input.url satisfies string;

  // Named limits: every create states its cost.
  const video = { tenantId: "t1", videoId: "v1", resolution: "4k" } as const;
  await client.createChain({
    typeName: "render-video",
    input: video,
    queue: {
      key: video.tenantId,
      cost: video.resolution === "4k" ? { cpu: 16, ramGb: 32 } : { cpu: 4, ramGb: 8 },
    },
  });
  await client.createChain({
    typeName: "transcribe-audio",
    input: { tenantId: "t1", audioId: "a1" },
    queue: { key: "t1", cost: { cpu: 1, ramGb: 2 } },
  });

  // -------------------------------------------------------------------------------------------
  // 5. Reads and control, next to getChain / listChains: typed per policy name
  // -------------------------------------------------------------------------------------------

  // A payment request taken by the old system: marked seen, so a create with it makes nothing.
  const carried = await client.createIdempotencyKey({ policy: "payment-request", key: "r0" });
  carried.outcome satisfies "created" | "existing";
  // A support agent lets a request be redone: the next create with the key makes a chain.
  (await client.deleteIdempotencyKey({ policy: "webhook-event", key: "evt_1" })) satisfies boolean;

  const webhookKey = await client.getIdempotencyKey({ policy: "webhook-event", key: "evt_1" });
  webhookKey?.chain?.typeName satisfies "handle-webhook" | undefined;
  webhookKey?.completedAt satisfies Date | null | undefined;
  webhookKey?.expiresAt satisfies Date | null | undefined;
  const webhookKeys = await client.listIdempotencyKeys({ policy: "webhook-event", limit: 50 });
  webhookKeys.nextCursor satisfies string | null;

  const crm = await client.getQueueKey({ policy: "crm-sync", key: "u1" });
  crm.running[0]?.typeName satisfies "sync-to-crm" | "import-from-crm" | undefined;

  const tenant = await client.getQueueKey({ policy: "per-tenant", key: "t1" });
  tenant.used satisfies number;
  tenant.parked satisfies number;
  tenant.paused satisfies boolean;
  const tenants = await client.listQueueKeys({ policy: "per-tenant" });
  tenants.items[0]?.key satisfies string | undefined;

  // A tenant's usage and the whole cluster's.
  const tenantCompute = await client.getQueueKey({ policy: "compute", key: "t1" });
  tenantCompute.used.cpu satisfies number;
  const cluster = await client.getQueueKey({ policy: "compute" });
  cluster.limit?.ramGb satisfies number | undefined;

  await client.pauseQueue({ policy: "heavy-exports" });
  await client.resumeQueue({ policy: "heavy-exports" });

  // -------------------------------------------------------------------------------------------
  // 6. Recurrences, addressed by chain type
  // -------------------------------------------------------------------------------------------

  const report = await client.setRecurrence({
    typeName: "build-report",
    schedule: { cron: "0 3 * * *", timeZone: "Europe/Berlin" },
    input: { day: "yesterday" },
  });
  report.changed satisfies boolean;
  await client.setRecurrence({
    typeName: "send-digest",
    key: "u1",
    schedule: { everyMs: 24 * 60 * 60 * 1000 },
    input: { userId: "u1", frequency: "daily" },
  });
  const digest = await client.getRecurrence({ typeName: "send-digest", key: "u1" });
  digest?.chain.input.frequency satisfies "daily" | "weekly" | undefined;
  // A user on vacation: no digests until they are back.
  await client.pauseRecurrence({ typeName: "send-digest", key: "u1" });
  await client.resumeRecurrence({ typeName: "send-digest", key: "u1" });
  // "Send my digest now": queuert's applyJobOutcome({ job, reschedule }) moves the series' waiting
  // occurrence, `digest.chain`, to now; it stays the series' run, with the series' input.
  digest?.paused satisfies boolean | undefined;

  const digests = await client.listRecurrences({ typeName: "send-digest" });
  digests.items[0]?.key satisfies string | undefined;
  const [u1, u2] = await client.getRecurrences({ typeName: "send-digest", keys: ["u1", "u2"] });
  u1?.schedule satisfies Schedule | undefined;
  u2?.paused satisfies boolean | undefined;

  // A series' history, for its dashboard page: its runs, newest due first.
  const runs = await client.listRecurrenceOccurrences({ typeName: "send-digest", key: "u1" });
  runs.items[0]?.dueAt satisfies Date | undefined;
  runs.items[0]?.chain.input.userId satisfies string | undefined;

  // A handler reading the due time it runs for, such as an hourly report under "bufferAll".
  const occurrence = await client.getRecurrenceOccurrence({
    typeName: "send-digest",
    chainId: "c1",
  });
  occurrence?.key satisfies string | undefined;
  occurrence?.dueAt satisfies Date | undefined;
  const occurrences = await client.getRecurrenceOccurrences({ chainIds: ["c1", "c2"] });
  occurrences[0]?.chain.typeName satisfies "build-report" | "send-digest" | undefined;
  (await client.deleteRecurrence({ typeName: "send-digest", key: "u1" })) satisfies boolean;

  // Upgrading from `deduplication`: at boot, until the column is dropped.
  const migrated = await client.migrateDeduplicationKeys();
  migrated.skipped.length satisfies number;
}

// ---------------------------------------------------------------------------------------------
// 7. What does not compile
// ---------------------------------------------------------------------------------------------

export async function invalidUseCases() {
  // A keyed policy without its key.
  // @ts-expect-error
  await client.createChain({ typeName: "sync-to-crm", input: { userId: "u1" } });

  // Only one of the two keys.
  // @ts-expect-error
  await client.createChain({
    typeName: "handle-webhook",
    input: { tenantId: "t1", eventId: "evt_1", payload: {} },
    idempotency: { key: "evt_1" },
  });

  // A key outside its type.
  await client.createChain({
    typeName: "send-email",
    input: { to: "a@b.c", provider: "ses", body: "hi" },
    // @ts-expect-error
    queue: { key: "mailgun" },
  });

  // Options for a policy the chain type does not have.
  await client.createChain({
    typeName: "resize-image",
    input: { url: "x" },
    // @ts-expect-error
    queue: { key: "t1" },
  });

  // Pausing a join queue: only wait queues hold chains back.
  // @ts-expect-error
  await client.pauseQueue({ policy: "crm-sync", key: "u1" });

  // A cost on a queue that counts chains.
  await client.createChain({
    typeName: "send-email",
    input: { to: "a@b.c", provider: "ses", body: "hi" },
    // @ts-expect-error
    queue: { key: "ses", cost: { cpu: 1 } },
  });

  // A per-key limit on a queue without keys.
  // @ts-expect-error
  await client.setQueueLimits({ policy: "heavy-exports", limitPerKey: 1 });

  // Limits on a join queue: it has none.
  // @ts-expect-error
  await client.setQueueLimits({ policy: "crm-sync", limit: 1 });

  // A count where the queue has named limits.
  // @ts-expect-error
  await client.setQueueLimits({ policy: "compute", limit: 100 });

  // A queue with named limits, without the cost.
  await client.createChain({
    typeName: "transcribe-audio",
    input: { tenantId: "t1", audioId: "a1" },
    // @ts-expect-error
    queue: { key: "t1" },
  });

  // A cost missing one of the queue's limits.
  await client.createChain({
    typeName: "transcribe-audio",
    input: { tenantId: "t1", audioId: "a1" },
    // @ts-expect-error
    queue: { key: "t1", cost: { cpu: 1 } },
  });

  // A name the queue does not limit.
  await client.createChain({
    typeName: "render-video",
    input: { tenantId: "t1", videoId: "v1", resolution: "1080p" },
    // @ts-expect-error
    queue: { key: "t1", cost: { gpu: 1 } },
  });

  // A key on a key-less queue.
  // @ts-expect-error
  await client.pauseQueue({ policy: "heavy-exports", key: "t1" });

  // A recurrence input that is not its chain type's input.
  await client.setRecurrence({
    typeName: "build-report",
    schedule: { everyMs: 1000 },
    // @ts-expect-error
    input: { userId: "u1" },
  });

  // A recurrence keyed per user without its key.
  // @ts-expect-error
  await client.getRecurrence({ typeName: "send-digest" });

  // A batch read of a chain type with one series: it has no keys.
  // @ts-expect-error
  await client.getRecurrences({ typeName: "build-report", keys: [] });

  // A keyed series' history without its key.
  // @ts-expect-error
  await client.listRecurrenceOccurrences({ typeName: "send-digest" });

  // A chain type that is not recurring.
  // @ts-expect-error
  await client.setRecurrence({ typeName: "resize-image", schedule: { everyMs: 1 }, input: {} });
}

// Idempotency settings are required: retention has no default.
defineChainPolicies({
  // @ts-expect-error
  r: { kind: "idempotency", key: typed<string>() },
});

// A property the policy's mode does not have: a join queue has no limit.
defineChainPolicies({
  // @ts-expect-error
  j: { kind: "queue", mode: "join", key: typed<string>(), limit: 2 },
});

// Debounce needs its delay.
defineChainPolicies({
  // @ts-expect-error
  d: { kind: "queue", mode: "debounce", key: typed<string>() },
});

// Throttle counts chains per window: no per-key limit.
defineChainPolicies({
  // @ts-expect-error
  t: { kind: "queue", mode: "throttle", key: typed<string>(), windowMs: 1000, limitPerKey: 1 },
});

// Capacity in a definition: it is set with setQueueLimits.
defineChainPolicies({
  // @ts-expect-error
  q: { kind: "queue", mode: "wait", key: typed<string>(), limitPerKey: 1 },
});

// A key the runtime would not know the type of.
defineChainPolicies({
  // @ts-expect-error
  k: { kind: "queue", mode: "join", key: "string" },
});

// A misspelled policy reference on a chain type.
defineJobTypes({
  // @ts-expect-error
  a: { entry: true, input: typed<null>(), queu: "per-tenant" },
});

// A chain type that names a policy of the wrong kind.
const wrongKindJobTypes = defineJobTypes({
  a: { entry: true, input: typed<null>(), queue: "webhook-event" },
});
createClient({
  jobTypes: wrongKindJobTypes,
  // @ts-expect-error
  chainPolicies: policies,
});

// A recurring chain type with policies: its series already runs one occurrence at a time.
const recurringQueued = defineChainPolicies({ q: { kind: "queue", mode: "wait" } });
const recurringQueuedJobTypes = defineJobTypes({
  a: { entry: true, input: typed<null>(), recurrence: true, queue: "q" },
});
createClient({
  // @ts-expect-error
  jobTypes: recurringQueuedJobTypes,
  chainPolicies: recurringQueued,
});

// A policy name declared by two slices.
createClient({
  jobTypes,
  // @ts-expect-error
  chainPolicies: [policies, defineChainPolicies({ "per-tenant": { kind: "queue", mode: "join" } })],
});

// A slice's chain type whose policy slice is not passed.
createClient({
  jobTypes: [jobTypes, billingJobTypes],
  // @ts-expect-error
  chainPolicies: policies,
});

// An overlap that needs an occurrence started while another runs: not yet.
defineJobTypes({
  // @ts-expect-error
  a: { entry: true, input: typed<null>(), recurrence: { overlap: "allowAll" } },
});

// A recurring chain type that is not an entry type.
const recurringContinuation = defineJobTypes({
  start: { entry: true, input: typed<null>(), continueWith: typed<{ typeName: "step" }>() },
  step: { input: typed<null>(), recurrence: true },
});
createClient({
  // @ts-expect-error
  jobTypes: recurringContinuation,
});
