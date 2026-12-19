---
"@queuert/dashboard": minor
---

The dashboard refreshes its data every 5 seconds while its tab is visible, can be refreshed on demand from the top bar, shows the status row of the home page on the type and worker pages, and keeps the worker page readable for workers with many job types.

- A refresh button (↻) in the top bar reloads the data on screen without reloading the page, spins while the reload runs, and shows in its tooltip how long ago the data was last loaded.
- `/chains/types`, `/jobs/types` and `/workers` open with the home page's status row for their kind, with its attention chips.
- The worker page shows the worker's running jobs right under its lease and concurrency, and lists its job types after them as compact chips, the first 24 with a "+N more" button and a filter once there are more than 12.
- Worker list rows show the first three job types by name and how many more the worker has.
- The dashboard loads each page's code when that page is first opened, so the first load fetches less code.
