import { describe, expectTypeOf, it } from "vitest";

import { defineJobTypes } from "../job-types/define-job-types.ts";
import type { JobTypeDefinitions } from "../job-types/job-types.ts";
import { createInProcessStateAdapter } from "../state-adapter.in-process/state-adapter.in-process.ts";
import type { BaseTxContext, StateAdapter } from "../state-adapter/state-adapter.ts";
import { typed } from "../typed.ts";
import { type Client, createClient } from "./client.ts";

const registry1 = defineJobTypes({
  "slice1.entry": {
    entry: true,
    input: typed<{ x: number }>(),
    output: typed<{ y: number }>(),
  },
});

type Defs1 = JobTypeDefinitions<typeof registry1>;

const registry2 = defineJobTypes({
  "slice2.entry": {
    entry: true,
    input: typed<{ a: string }>(),
    output: typed<{ b: string }>(),
  },
});

type Defs2 = JobTypeDefinitions<typeof registry2>;

const stateAdapter = createInProcessStateAdapter({ mode: "async" });
const mergedClient = createClient({
  stateAdapter,
  jobTypes: [registry1, registry2],
});

describe("Client covariance", () => {
  it("Client<A | B> is assignable to Client<A>", () => {
    const acceptDefs1Client = <TTxContext extends BaseTxContext>(
      _client: Client<Defs1, StateAdapter<TTxContext, any, any, "async">>,
    ) => {};

    acceptDefs1Client(mergedClient);
  });

  it("Client<A | B> is assignable to Client<B>", () => {
    const acceptDefs2Client = <TTxContext extends BaseTxContext>(
      _client: Client<Defs2, StateAdapter<TTxContext, any, any, "async">>,
    ) => {};

    acceptDefs2Client(mergedClient);
  });

  it("Client<A> is not assignable to Client<B>", () => {
    type ClientDefs1 = Client<Defs1, StateAdapter<BaseTxContext, any, any, "async">>;
    type ClientDefs2 = Client<Defs2, StateAdapter<BaseTxContext, any, any, "async">>;

    expectTypeOf<ClientDefs1>().not.toExtend<ClientDefs2>();
    expectTypeOf<ClientDefs2>().not.toExtend<ClientDefs1>();
  });
});
