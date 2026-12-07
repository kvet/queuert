# Type complexity

Last run 2026-12-07 · commit 7a3e25d1 · load average 4.04 · TS 6, TS 7, tsrs

## Type-check time (ms)

| Scenario                     | TS 6 | TS 7 | tsrs |
| ---------------------------- | ---: | ---: | ---: |
| Linear: 1 type               |  354 |   80 |   46 |
| Linear: 5 types              |  344 |   83 |   47 |
| Linear: 10 types             |  336 |   83 |   49 |
| Linear: 20 types             |  367 |   88 |   51 |
| Linear: 50 types             |  411 |  100 |   55 |
| Linear: 100 types            |  465 |  121 |   57 |
| Branched: 2w x 2d            |  329 |   83 |   47 |
| Branched: 3w x 3d            |  371 |   94 |   53 |
| Branched: 4w x 3d            |  438 |  114 |   54 |
| Branched: 2w x 6d            |  487 |  138 |   59 |
| Blockers: 3 steps            |  342 |   85 |   49 |
| Blockers: 8 steps            |  395 |   94 |   51 |
| Blockers: 15 steps           |  423 |  108 |   55 |
| Blockers: 25 steps           |  495 |  133 |   68 |
| Loop: 5 steps                |  346 |   80 |   50 |
| Loop: 10 steps               |  339 |   83 |   52 |
| Loop: 20 steps               |  354 |   88 |   52 |
| Loop: 50 steps               |  396 |   99 |   58 |
| Merge: 2 x 50                |  449 |  115 |   61 |
| Merge: 5 x 50                |  569 |  166 |   67 |
| Merge: 10 x 50               |  755 |  253 |   88 |
| Merge: 20 x 50               | 1168 |  447 |  131 |
| Merge: 50 x 50               | 2532 | 1111 |  296 |
| Health: 2 x 50               |  463 |  119 |   56 |
| Health: 5 x 50               |  582 |  168 |   68 |
| Health: 10 x 50              |  787 |  262 |   89 |
| Health: 20 x 50              | 1201 |  455 |  134 |
| Health: 50 x 50              | 2551 | 1158 |  305 |
| Create: 2 x 50               |  423 |  104 |   52 |
| Describe: 2 x 50             |  432 |  105 |   53 |
| Create: 10 x 50              |  713 |  185 |   73 |
| Describe: 10 x 50            |  738 |  193 |   77 |
| Create: 50 x 50              | 2368 |  760 |  219 |
| Describe: 50 x 50            | 2570 |  823 |  238 |
| Middleware: 1 on linear-100  |  458 |  121 |   56 |
| Middleware: 2 on linear-100  |  492 |  121 |   57 |
| Middleware: 5 on linear-100  |  484 |  125 |   56 |
| Middleware: 10 on linear-100 |  460 |  125 |   56 |

## Instantiations

| Scenario                     | Job types |    TS 6 |    TS 7 |    tsrs |
| ---------------------------- | --------: | ------: | ------: | ------: |
| Linear: 1 type               |         1 |   26106 |   26047 |   26170 |
| Linear: 5 types              |         5 |   29959 |   29915 |   29975 |
| Linear: 10 types             |        10 |   34439 |   34395 |   34370 |
| Linear: 20 types             |        20 |   43399 |   43355 |   43160 |
| Linear: 50 types             |        50 |   70279 |   70235 |   69530 |
| Linear: 100 types            |       100 |  115079 |  115035 |  113480 |
| Branched: 2w x 2d            |         7 |   31808 |   31767 |   31793 |
| Branched: 3w x 3d            |        40 |   61761 |   61743 |   61208 |
| Branched: 4w x 3d            |        85 |  102668 |  102687 |  101387 |
| Branched: 2w x 6d            |       127 |  140468 |  140487 |  138473 |
| Blockers: 3 steps            |        10 |   36897 |   36853 |   36828 |
| Blockers: 8 steps            |        30 |   62007 |   61963 |   61598 |
| Blockers: 15 steps           |        58 |  103209 |  103165 |  102324 |
| Blockers: 25 steps           |        98 |  174309 |  174265 |  172744 |
| Loop: 5 steps                |         6 |   31335 |   31292 |   31335 |
| Loop: 10 steps               |        11 |   35895 |   35852 |   35810 |
| Loop: 20 steps               |        21 |   45015 |   44972 |   44760 |
| Loop: 50 steps               |        51 |   72375 |   72332 |   71610 |
| Merge: 2 x 50                |       100 |  121413 |  121375 |  119929 |
| Merge: 5 x 50                |       250 |  257291 |  257283 |  253464 |
| Merge: 10 x 50               |       500 |  485901 |  485943 |  478169 |
| Merge: 20 x 50               |      1000 |  945254 |  945396 |  929712 |
| Merge: 50 x 50               |      2500 | 2357951 | 2358393 | 2318979 |
| Health: 2 x 50               |       100 |  125245 |  125278 |  123632 |
| Health: 5 x 50               |       250 |  265404 |  265467 |  261148 |
| Health: 10 x 50              |       500 |  501979 |  502092 |  493318 |
| Health: 20 x 50              |      1000 |  978603 |  978816 |  961132 |
| Health: 50 x 50              |      2500 | 2458709 | 2459222 | 2414808 |
| Create: 2 x 50               |       100 |   84327 |   84265 |   82806 |
| Describe: 2 x 50             |       100 |   85717 |   85726 |   84267 |
| Create: 10 x 50              |       500 |  302283 |  302245 |  294410 |
| Describe: 10 x 50            |       500 |  305121 |  305154 |  297319 |
| Create: 50 x 50              |      2500 | 1409993 | 1410075 | 1370360 |
| Describe: 50 x 50            |      2500 | 1420071 | 1420224 | 1380509 |
| Middleware: 1 on linear-100  |       100 |  115079 |  115035 |  113480 |
| Middleware: 2 on linear-100  |       100 |  115272 |  115228 |  113673 |
| Middleware: 5 on linear-100  |       100 |  115884 |  115840 |  114285 |
| Middleware: 10 on linear-100 |       100 |  117185 |  117140 |  115585 |

## Environment

| Setting    |                                   Value |
| ---------- | --------------------------------------: |
| Machine    |           Apple M5 Pro, 15 cores, 48 GB |
| Power mode |                              High power |
| OS         |                            macOS 26.7.3 |
| Runtime    |                        Node.js v24.22.1 |
| Containers | Docker Desktop 4.101.0 (247714) 29.10.1 |
