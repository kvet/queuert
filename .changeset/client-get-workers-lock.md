---
"queuert": minor
---

The client's `getWorker` and `getWorkers` take `lock: "exclusive"`, as `getJob(s)`, `getChain(s)` and `getChainTailJob(s)` do: inside the caller's transaction, the read locks each found worker's row until the transaction ends, and a locked read without a transaction context does not compile and throws at runtime.
