# Throttle

Slice 10 of [chain policies](README.md), on the queue key claim of [join queues](join-queues.md).

## API

Queue policies with `mode: "throttle"`, `windowMs` and `limit`, default 1. A key gets at most `limit` chains per window; creates past it get the window's latest chain back.

## Open

1. **The latest chain after it ended:** throttle returns it after its `queue_chain` row is gone, so it needs a row of its own.
2. **Fixed or sliding window.**
3. **Naming.** Inngest's `throttle` delays extra runs, which is pacing here, and calls dropping them `rateLimit`. Users coming from Inngest read `throttle` the wrong way round. `limit` here is also a third meaning of the word, next to the queue's limit and pacing's; `perWindow` would avoid it.
