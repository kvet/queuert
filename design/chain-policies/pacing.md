# Pacing

Slice 8 of [chain policies](README.md), on [wait queues](wait-queues.md). Starts per window, as part of admission.

## API

`setQueueLimits({ pacing: { limit, windowMs } })` caps starts per window, per key, as part of admission.

## Open

1. **Where pacing is counted:** per attempt, including retries, or per chain start.
2. **Pacing per key:** whether `setQueueKeyLimit` also sets a key's pacing.
3. **The window is stored** while other windows live in definitions.
4. **Storage:** the window's starts, which the queue tables don't hold yet.
