---
"@queuert/postgres": patch
---

`createChains` with about 1,000 chains in one call on PostgreSQL no longer triggers JIT compilation when the driver plans each call anew, as one without prepared statements does. The planner cost of the insert grew quadratically with the batch and crossed `jit_above_cost`; 1,000 chains now take about 15 ms instead of about 700 ms. Batches of 100 were below the threshold and take about as long as before.
