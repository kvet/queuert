# Slice 6: recurrence

One live run per key, live meaning it exists and has not completed. A create under a key with a live run returns it, `recurrenceExisted: true`, and stores the create's request for the next runs, so a boot is idempotent and a changed rule applies from the next run. When a run completes, the stored request, priority and every middleware's options, is replayed through the type's whole stack at what `nextRun` returns.

## API

- `defineRecurrenceMiddleware`, `createRecurrenceMiddleware(definition, { stateAdapter, nextRun })`; `RecurrenceStateAdapter` on every adapter.
- `nextRun` reads the completed chain and decides. By default the next run is due at the completed run's `dueSince` plus `afterMs`, so runs keep their grid. A cron rule is typed by the definition and read by `nextRun`; `null` ends the recurrence.
- `client.middlewares[name].getRecurrence({ key })` and `stopRecurrence({ key })`. Deleting the live run stops it too.
- A create without the option is a one-off run beside it; a live run of another chain type under the key throws `ChainTypeMismatchError`.

## Data

- A row per key: chain ID and request, both null for the placeholder the lock inserts, so two boots at once make one run.

## Done when

- [ ] Conformance on every adapter: two boots make one run; completion schedules the next at `dueSince + afterMs`; a late run is followed by runs already due; stop and delete end it; a changed request applies from the next run.
- [ ] A cron example with croner; a guide.
- [ ] A changeset, minor.
