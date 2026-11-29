# @queuert/ipc

## 0.19.0

### Minor Changes

- 1277d21: `NotifyAdapter` listens for chain completions and lost attempts on many ids with one call, so `awaitChains` holds one subscription for all its chains instead of one per chain. Custom notify adapters need to implement the new method signatures.

  - `listenChainCompleted(chainId, onNotification)` becomes `listenChainsCompleted(chainIds, onNotification)`, and `onNotification` receives the completed chain's id.
  - `listenJobAttemptLost(jobId, onNotification)` becomes `listenJobAttemptsLost(jobIds, onNotification)`, and `onNotification` receives the job's id.
  - `listenJobScheduled` is renamed `listenJobsScheduled`, matching `notifyJobsScheduled`.
  - The PostgreSQL, Redis, NATS and IPC notify adapters register a listener for every id in one step.
  - `notify_adapter_error` log entries name the operations `listenJobsScheduled`, `listenChainsCompleted` and `listenJobAttemptsLost`.

- Queuert 0.19 lets you lock reads and apply job outcomes from your own transactions, adds experimental batched processors and health signals for failing jobs and overdue chains, and supports REPEATABLE READ and SERIALIZABLE on PostgreSQL and MySQL. It ships the breaking `002_schema_v2` migration and reworks the adapter contracts, so stop 0.18 processes once 0.19 is deployed, and custom adapters need updating.

### Patch Changes

- Updated dependencies [c7a8f71]
- Updated dependencies [2e56c7e]
- Updated dependencies [530a0de]
- Updated dependencies [bae523c]
- Updated dependencies [bae523c]
- Updated dependencies [be357b9]
- Updated dependencies [0b14f20]
- Updated dependencies [1277d21]
- Updated dependencies [b5a1dcb]
- Updated dependencies [c8e8113]
- Updated dependencies [f6fdbf9]
- Updated dependencies [76a99fd]
- Updated dependencies [c60f1ce]
- Updated dependencies [e63bd8d]
- Updated dependencies [d664cf5]
- Updated dependencies [9939bcf]
- Updated dependencies [c7a8f71]
- Updated dependencies
- Updated dependencies [b7ec784]
- Updated dependencies [cce3e79]
- Updated dependencies [28448c5]
- Updated dependencies [940d9ab]
- Updated dependencies [530a0de]
- Updated dependencies [9b83147]
- Updated dependencies [bae523c]
  - queuert@0.19.0

## 0.18.0

### Minor Changes

- bce5c32: `@queuert/ipc` is now published, as an experimental package. Its notify adapter delivers job notifications between processes on one host over Unix sockets (named pipes on Windows), with no broker to run: processes that pass the same directory find each other through registry files in it. It is a `NotifyAdapter<"sync">`, for setups such as worker processes sharing one SQLite database file through a synchronous provider.

  - New package `@queuert/ipc` with `createIpcNotifyAdapter`.

- Queuert 0.18 can run synchronously inside your driver's own transaction. It adds experimental MySQL/MariaDB and Redis state adapters, a broker-free IPC notify adapter and a public migrator for your own migrations. Schema fencing protects state across upgrades, and the release reworks tx hooks, the worker runner, job type codecs and adapter conformance, with breaking API changes and a Node.js 24 minimum.

### Patch Changes

- Updated dependencies [8e6214a]
- Updated dependencies [5faa717]
- Updated dependencies [23481af]
- Updated dependencies [fa5f72e]
- Updated dependencies [9358147]
- Updated dependencies [77e02a0]
- Updated dependencies [bce5c32]
- Updated dependencies [aedda52]
- Updated dependencies [68cb9eb]
- Updated dependencies [0834205]
- Updated dependencies [9832912]
- Updated dependencies [b1c0838]
- Updated dependencies [6df6caf]
- Updated dependencies
- Updated dependencies [cb19191]
- Updated dependencies [e4244e4]
- Updated dependencies [9e6c2b5]
- Updated dependencies [bce5c32]
- Updated dependencies [cf464c5]
- Updated dependencies [747cd37]
- Updated dependencies [cf464c5]
  - queuert@0.18.0
