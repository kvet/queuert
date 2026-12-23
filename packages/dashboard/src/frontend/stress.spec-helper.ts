import { type JobTypes, type JsonSchema, defineCustomJobTypes } from "queuert";

export type JobTypeSpec = {
  entry?: boolean;
  next?: readonly string[];
  blockers?: readonly (readonly string[])[];
  restBlockers?: readonly string[];
  fields?: readonly string[];
};

export type RegistrySpec = Record<string, JobTypeSpec>;

const objectSchema = (fields: readonly string[]): JsonSchema => ({
  type: "object",
  properties: Object.fromEntries(fields.map((field) => [field, { type: "string" }])),
  required: [...fields],
});

export const describedJobTypes = (spec: RegistrySpec): JobTypes<any> =>
  defineCustomJobTypes<any>({
    getTypeNames: () => Object.keys(spec),
    validateEntry: () => {},
    encodeInput: (_typeName, input) => input,
    decodeInput: (_typeName, input) => input,
    encodeOutput: (_typeName, output) => output,
    decodeOutput: (_typeName, output) => output,
    validateContinueWith: () => {},
    validateBlockers: () => {},
    describeJobType: (typeName) => {
      const jobType = spec[typeName];
      const fields = jobType.fields ?? [`${typeName.split(/[.:/]/).at(-1)}Id`];
      return {
        entry: jobType.entry === true,
        input: objectSchema(fields),
        output:
          (jobType.next ?? []).length > 0 && !(jobType.next ?? []).includes(typeName)
            ? null
            : objectSchema([...fields, "done"]),
        continueWith: (jobType.next ?? []).map((next) => ({ typeName: next })),
        blockers: [
          ...(jobType.blockers ?? []).map((references) => ({
            references: references.map((reference) => ({ typeName: reference })),
            rest: false,
          })),
          ...((jobType.restBlockers ?? []).length > 0
            ? [
                {
                  references: (jobType.restBlockers ?? []).map((reference) => ({
                    typeName: reference,
                  })),
                  rest: true,
                },
              ]
            : []),
        ],
      };
    },
  });

export const chainOf = (
  name: string,
  steps: readonly string[] = [],
  options: { blockers?: readonly (readonly string[])[]; loopLast?: boolean } = {},
): RegistrySpec => {
  const names = [name, ...steps.map((step) => `${name}.${step}`)];
  return Object.fromEntries(
    names.map((typeName, index) => {
      const next = names[index + 1];
      return [
        typeName,
        {
          entry: index === 0 ? true : undefined,
          next:
            next !== undefined
              ? [next]
              : options.loopLast === true && names.length > 1
                ? [typeName]
                : [],
          blockers: index === 0 ? options.blockers : undefined,
        },
      ];
    }),
  );
};

const LONG_RECONCILE =
  "billing.reconcile-quarterly-ledger-entries-against-external-payment-provider-settlement-reports";
const LONG_RETURN =
  "shipping.return-merchandise-authorization-flow-with-carrier-pickup-and-warehouse-inspection";
const LONG_STANDALONE =
  "a-very-long-standalone-chain-type-name-without-any-domain-prefix-that-goes-on-and-on-to-100";

export const longNameScenario: RegistrySpec = {
  ...chainOf("billing.charge", ["authorize", "capture", "receipt"]),
  ...chainOf("billing.refund", ["validate", "issue"], { blockers: [["billing.charge"]] }),
  ...chainOf(
    LONG_RECONCILE,
    [
      "download-settlement-files-from-provider-sftp-and-verify-checksums",
      "match-ledger-rows",
      "publish-discrepancy-report-to-finance",
    ],
    { blockers: [["billing.charge"]] },
  ),
  ...chainOf("billing.invoice-generate-and-send-to-customer-with-pdf-attachment-and-tax", [
    "render",
    "send",
  ]),
  ...Object.assign(
    {},
    ...Array.from({ length: 14 }, (_, index) => chainOf(`billing.task-${index}`)),
  ),
  ...chainOf("shipping.label", ["quote", "buy"], { blockers: [["billing.charge"]] }),
  ...chainOf("shipping.track", ["poll"], { blockers: [["shipping.label"]], loopLast: true }),
  ...chainOf(LONG_RETURN, ["schedule-pickup", "inspect", "restock"], {
    blockers: [["shipping.label"], [LONG_RECONCILE]],
  }),
  ...chainOf("notify.email"),
  ...chainOf("notify.sms"),
  ...chainOf("notify.digest", [], { blockers: [["notify.email"], ["notify.sms"]] }),
  ...Object.assign({}, ...Array.from({ length: 20 }, (_, index) => chainOf(`standalone-${index}`))),
  ...chainOf(
    LONG_STANDALONE,
    ["first-step-with-a-long-name", "second-step-with-an-even-longer-name-than-the-first"],
    { blockers: [["billing.refund"]] },
  ),
};

export const longNames = {
  reconcile: LONG_RECONCILE,
  returns: LONG_RETURN,
  standalone: LONG_STANDALONE,
};

export const shapesScenario: RegistrySpec = {
  greet: { entry: true },
  "order:validate": { entry: true, next: ["order:process"] },
  "order:process": { next: ["order:complete"] },
  "order:complete": {},
  "fetch-user": { entry: true },
  "fetch-permissions": { entry: true },
  "process-with-blockers": { entry: true, blockers: [["fetch-user"], ["fetch-permissions"]] },
  "count-step": { entry: true, next: ["count-step"] },
  "payment:authorize": { entry: true, next: ["payment:review", "payment:capture"] },
  "payment:review": { next: ["payment:capture", "payment:decline"] },
  "payment:capture": {},
  "payment:decline": {},
  "import:start": { entry: true, next: ["import:fetch-page"] },
  "import:fetch-page": { next: ["import:store-page"] },
  "import:store-page": { next: ["import:fetch-page", "import:finalize"] },
  "import:finalize": {},
  "report:shard": { entry: true },
  "report:plan": { entry: true, next: ["report:aggregate"] },
  "report:aggregate": { restBlockers: ["report:shard"] },
  "fulfillment:pack": {
    entry: true,
    next: ["fulfillment:ship"],
    blockers: [["payment:authorize"]],
  },
  "fulfillment:ship": {},
};

export const wideChainScenario: RegistrySpec = {
  ...chainOf(
    "pipeline.ingest",
    Array.from({ length: 13 }, (_, index) => `stage-${index + 1}`),
  ),
  "pipeline.ingest.stage-4": {
    next: ["pipeline.ingest.stage-5", "pipeline.ingest.stage-2"],
  },
  ...chainOf("pipeline.upstream"),
  "pipeline.ingest": {
    entry: true,
    next: ["pipeline.ingest.stage-1"],
    blockers: [["pipeline.upstream"]],
  },
};

export const manyChainTypesScenario = (count: number): RegistrySpec => {
  const domains = Array.from({ length: 12 }, (_, index) => `domain-${index}`);
  const spec: RegistrySpec = {};
  for (let index = 0; index < count; index++) {
    const domain = domains[index % domains.length];
    const name = `${domain}.chain-type-${index}`;
    const stepCount = index % 5;
    const blocker =
      index % 7 === 3
        ? `${domains[(index + 5) % domains.length]}.chain-type-${(index + 5) % count}`
        : undefined;
    Object.assign(
      spec,
      chainOf(
        name,
        Array.from({ length: stepCount }, (_, step) => `step-${step + 1}`),
        blocker === undefined || blocker === name ? {} : { blockers: [[blocker]] },
      ),
    );
  }
  return spec;
};

export const scaleScenario = (chainTypeCount: number, jobTypeCount: number): RegistrySpec => {
  const domains = Array.from({ length: 16 }, (_, index) => `area-${index}`);
  const names = Array.from(
    { length: chainTypeCount },
    (_, index) => `${domains[index % domains.length]}.flow-${index}`,
  );
  const extra = jobTypeCount - chainTypeCount;
  return Object.assign(
    {},
    ...names.map((name, index) =>
      chainOf(
        name,
        Array.from(
          {
            length:
              Math.floor(((index + 1) * extra) / chainTypeCount) -
              Math.floor((index * extra) / chainTypeCount),
          },
          (_, step) => `step-${step + 1}`,
        ),
        index % 5 === 2 ? { blockers: [[names[(index + 7) % chainTypeCount]]] } : {},
      ),
    ),
  );
};

export const hubScenario: RegistrySpec = {
  ...chainOf("hub.source", ["prepare", "publish"]),
  ...Object.assign(
    {},
    ...Array.from({ length: 24 }, (_, index) =>
      chainOf(`consumers.consumer-${index}`, ["work"], { blockers: [["hub.source"]] }),
    ),
  ),
  ...Object.assign(
    {},
    ...Array.from({ length: 9 }, (_, index) => chainOf(`inputs.input-${index}`)),
  ),
  "hub.source": {
    entry: true,
    next: ["hub.source.prepare"],
    blockers: Array.from({ length: 9 }, (_, index) => [`inputs.input-${index}`]),
  },
};
