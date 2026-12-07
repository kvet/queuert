# Chain policies prototype

The API of [chain policies](../chain-policies/README.md), as types only. [api.ts](api.ts) declares it and [use-cases.ts](use-cases.ts) uses it. Every invalid case there is marked `@ts-expect-error`, so `pnpm exec tsc -p design/policies-prototype` passes only when the valid calls compile and the invalid ones fail.

`typed<T>()` is queuert's own, imported from `packages/core`. Each slice of the design moves its part of `api.ts` into the packages and its cases from `use-cases.ts` into type specs.
