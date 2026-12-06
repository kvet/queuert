---
"@queuert/dashboard": minor
---

The dashboard refreshes its data every 5 seconds while its tab is visible, can be refreshed on demand from the top bar, shows the status row of the home page on the type and worker pages, and keeps the worker page readable for workers with many job types.

- An Auto-refresh toggle in the top bar turns the 5-second refresh on and off; it is on by default and the choice is kept in the browser.
- A refresh button (↻) next to it reloads the data on screen without reloading the page and spins while the reload runs.
- `/chains/types`, `/jobs/types` and `/workers` open with the home page's status row for their kind, with its attention chips.
- The worker page shows the worker's running jobs right under its lease and concurrency, and lists its job types after them as compact chips, the first 24 with a "+N more" button and a filter once there are more than 12.
- Worker list rows show the first three job types by name and how many more the worker has.
- The dashboard loads each page's code when that page is first opened, so the first load fetches less code.
