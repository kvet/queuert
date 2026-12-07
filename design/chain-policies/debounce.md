# Debounce

Slice 9 of [chain policies](README.md), on the queue key claim of [join queues](join-queues.md).

## API

Queue policies with `mode: "debounce"` and `delayMs`. A burst of creates under a key runs once, `delayMs` after the last one: while the key's chain hasn't started, a create gets it back as `"existing"` and pushes its start.

## Open

1. **Locking the pending head** to push its start, against "a create locks no chain row".
2. **Latest input or a maximum wait,** which every other library with debounce has, were cut to keep it per-key timing.
