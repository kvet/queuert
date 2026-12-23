# Type complexity

Last run 2026-12-21 · commit 7a62c351 · load average 7.51 · TS 6, TS 7, tsrs

## Type-check time (ms)

| Scenario                     | TS 6 | TS 7 | tsrs |
| ---------------------------- | ---: | ---: | ---: |
| Linear: 1 type               |  345 |   69 |   47 |
| Linear: 5 types              |  331 |   72 |   48 |
| Linear: 10 types             |  326 |   71 |   50 |
| Linear: 20 types             |  337 |   73 |   48 |
| Linear: 50 types             |  373 |   80 |   50 |
| Linear: 100 types            |  444 |   88 |   54 |
| Branched: 2w x 2d            |  320 |   69 |   47 |
| Branched: 3w x 3d            |  369 |   76 |   50 |
| Branched: 4w x 3d            |  432 |   85 |   54 |
| Branched: 2w x 6d            |  471 |   95 |   57 |
| Blockers: 3 steps            |  330 |   73 |   51 |
| Blockers: 8 steps            |  361 |   77 |   50 |
| Blockers: 15 steps           |  408 |   85 |   52 |
| Blockers: 25 steps           |  468 |   96 |   58 |
| Loop: 5 steps                |  322 |   72 |   48 |
| Loop: 10 steps               |  328 |   73 |   49 |
| Loop: 20 steps               |  343 |   75 |   49 |
| Loop: 50 steps               |  381 |   81 |   53 |
| Merge: 2 x 50                |  430 |   89 |   54 |
| Merge: 5 x 50                |  567 |  115 |   65 |
| Merge: 10 x 50               |  746 |  159 |   80 |
| Merge: 20 x 50               | 1102 |  255 |  116 |
| Merge: 50 x 50               | 2411 |  598 |  228 |
| Health: 2 x 50               |  443 |   90 |   56 |
| Health: 5 x 50               |  570 |  117 |   66 |
| Health: 10 x 50              |  771 |  163 |   84 |
| Health: 20 x 50              | 1190 |  269 |  121 |
| Health: 50 x 50              | 2628 |  619 |  236 |
| Create: 2 x 50               |  426 |   83 |   52 |
| Describe: 2 x 50             |  434 |   84 |   53 |
| Create: 10 x 50              |  705 |  134 |   72 |
| Describe: 10 x 50            |  729 |  139 |   74 |
| Create: 50 x 50              | 2361 |  460 |  178 |
| Describe: 50 x 50            | 2490 |  488 |  187 |
| Middleware: 1 on linear-100  |  449 |   91 |   57 |
| Middleware: 2 on linear-100  |  458 |   89 |   55 |
| Middleware: 5 on linear-100  |  453 |   91 |   55 |
| Middleware: 10 on linear-100 |  455 |   90 |   56 |

## Instantiations

| Scenario                     | Job types |    TS 6 |    TS 7 |    tsrs |
| ---------------------------- | --------: | ------: | ------: | ------: |
| Linear: 1 type               |         1 |   26184 |   26176 |   26176 |
| Linear: 5 types              |         5 |   30048 |   30066 |   30066 |
| Linear: 10 types             |        10 |   34538 |   34561 |   34561 |
| Linear: 20 types             |        20 |   43518 |   43551 |   43551 |
| Linear: 50 types             |        50 |   70458 |   70521 |   70521 |
| Linear: 100 types            |       100 |  115358 |  115471 |  115471 |
| Branched: 2w x 2d            |         7 |   31901 |   31924 |   31924 |
| Branched: 3w x 3d            |        40 |   61920 |   61999 |   61999 |
| Branched: 4w x 3d            |        85 |  102917 |  103078 |  103078 |
| Branched: 2w x 6d            |       127 |  140801 |  141004 |  141004 |
| Blockers: 3 steps            |        10 |   37047 |   37074 |   37074 |
| Blockers: 8 steps            |        30 |   62322 |   62369 |   62369 |
| Blockers: 15 steps           |        58 |  103755 |  103830 |  103830 |
| Blockers: 25 steps           |        98 |  175185 |  175300 |  175300 |
| Loop: 5 steps                |         6 |   31427 |   31451 |   31451 |
| Loop: 10 steps               |        11 |   35997 |   36026 |   36026 |
| Loop: 20 steps               |        21 |   45137 |   45176 |   45176 |
| Loop: 50 steps               |        51 |   72557 |   72626 |   72626 |
| Merge: 2 x 50                |       100 |  121691 |  121913 |  121913 |
| Merge: 5 x 50                |       250 |  257866 |  258424 |  258424 |
| Merge: 10 x 50               |       500 |  486971 |  488089 |  488089 |
| Merge: 20 x 50               |      1000 |  947314 |  949552 |  949552 |
| Merge: 50 x 50               |      2500 | 2362981 | 2368579 | 2368579 |
| Health: 2 x 50               |       100 |  125523 |  125754 |  125754 |
| Health: 5 x 50               |       250 |  265979 |  266546 |  266546 |
| Health: 10 x 50              |       500 |  503049 |  504176 |  504176 |
| Health: 20 x 50              |      1000 |  980663 |  982910 |  982910 |
| Health: 50 x 50              |      2500 | 2463739 | 2469346 | 2469346 |
| Create: 2 x 50               |       100 |   84372 |   84568 |   84568 |
| Describe: 2 x 50             |       100 |   85762 |   86029 |   86029 |
| Create: 10 x 50              |       500 |  302232 |  303276 |  303276 |
| Describe: 10 x 50            |       500 |  305070 |  306185 |  306185 |
| Create: 50 x 50              |      2500 | 1409462 | 1414746 | 1414746 |
| Describe: 50 x 50            |      2500 | 1419540 | 1424895 | 1424895 |
| Middleware: 1 on linear-100  |       100 |  115358 |  115471 |  115471 |
| Middleware: 2 on linear-100  |       100 |  115551 |  115664 |  115664 |
| Middleware: 5 on linear-100  |       100 |  116163 |  116276 |  116276 |
| Middleware: 10 on linear-100 |       100 |  117464 |  117576 |  117576 |

## Environment

| Setting    |                                   Value |
| ---------- | --------------------------------------: |
| Machine    |           Apple M5 Pro, 15 cores, 48 GB |
| Power mode |                              High power |
| OS         |                              macOS 27.3 |
| Runtime    |                        Node.js v24.22.1 |
| Containers | Docker Desktop 4.103.0 (249122) 29.10.2 |
