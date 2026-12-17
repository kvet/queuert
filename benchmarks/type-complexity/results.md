# Type complexity

Last run 2026-12-16 · commit c7faa5f8 · load average 1.92 · TS 6, TS 7, tsrs

## Type-check time (ms)

| Scenario                     | TS 6 | TS 7 | tsrs |
| ---------------------------- | ---: | ---: | ---: |
| Linear: 1 type               |  327 |   81 |   47 |
| Linear: 5 types              |  327 |   81 |   48 |
| Linear: 10 types             |  330 |   84 |   49 |
| Linear: 20 types             |  342 |   88 |   50 |
| Linear: 50 types             |  388 |   99 |   52 |
| Linear: 100 types            |  444 |  120 |   56 |
| Branched: 2w x 2d            |  329 |   83 |   48 |
| Branched: 3w x 3d            |  369 |   95 |   51 |
| Branched: 4w x 3d            |  439 |  112 |   55 |
| Branched: 2w x 6d            |  478 |  136 |   60 |
| Blockers: 3 steps            |  346 |   84 |   49 |
| Blockers: 8 steps            |  385 |   94 |   51 |
| Blockers: 15 steps           |  415 |  107 |   55 |
| Blockers: 25 steps           |  482 |  133 |   61 |
| Loop: 5 steps                |  330 |   82 |   47 |
| Loop: 10 steps               |  339 |   83 |   48 |
| Loop: 20 steps               |  349 |   87 |   50 |
| Loop: 50 steps               |  398 |  100 |   53 |
| Merge: 2 x 50                |  442 |  115 |   57 |
| Merge: 5 x 50                |  573 |  167 |   68 |
| Merge: 10 x 50               |  740 |  253 |   89 |
| Merge: 20 x 50               | 1096 |  436 |  132 |
| Merge: 50 x 50               | 2414 | 1098 |  298 |
| Health: 2 x 50               |  449 |  119 |   57 |
| Health: 5 x 50               |  581 |  169 |   68 |
| Health: 10 x 50              |  760 |  260 |   90 |
| Health: 20 x 50              | 1170 |  455 |  134 |
| Health: 50 x 50              | 2530 | 1134 |  305 |
| Create: 2 x 50               |  421 |  102 |   53 |
| Describe: 2 x 50             |  435 |  105 |   53 |
| Create: 10 x 50              |  697 |  185 |   74 |
| Describe: 10 x 50            |  712 |  194 |   76 |
| Create: 50 x 50              | 2336 |  756 |  228 |
| Describe: 50 x 50            | 2445 |  822 |  233 |
| Middleware: 1 on linear-100  |  438 |  119 |   57 |
| Middleware: 2 on linear-100  |  444 |  121 |   57 |
| Middleware: 5 on linear-100  |  450 |  124 |   56 |
| Middleware: 10 on linear-100 |  450 |  124 |   61 |

## Instantiations

| Scenario                     | Job types |    TS 6 |    TS 7 |    tsrs |
| ---------------------------- | --------: | ------: | ------: | ------: |
| Linear: 1 type               |         1 |   26184 |   26125 |   26248 |
| Linear: 5 types              |         5 |   30048 |   30004 |   30064 |
| Linear: 10 types             |        10 |   34538 |   34494 |   34469 |
| Linear: 20 types             |        20 |   43518 |   43474 |   43279 |
| Linear: 50 types             |        50 |   70458 |   70414 |   69709 |
| Linear: 100 types            |       100 |  115358 |  115314 |  113759 |
| Branched: 2w x 2d            |         7 |   31901 |   31860 |   31886 |
| Branched: 3w x 3d            |        40 |   61920 |   61902 |   61367 |
| Branched: 4w x 3d            |        85 |  102917 |  102936 |  101636 |
| Branched: 2w x 6d            |       127 |  140801 |  140820 |  138806 |
| Blockers: 3 steps            |        10 |   37047 |   37003 |   36978 |
| Blockers: 8 steps            |        30 |   62322 |   62278 |   61913 |
| Blockers: 15 steps           |        58 |  103755 |  103711 |  102870 |
| Blockers: 25 steps           |        98 |  175185 |  175141 |  173620 |
| Loop: 5 steps                |         6 |   31427 |   31384 |   31427 |
| Loop: 10 steps               |        11 |   35997 |   35954 |   35912 |
| Loop: 20 steps               |        21 |   45137 |   45094 |   44882 |
| Loop: 50 steps               |        51 |   72557 |   72514 |   71792 |
| Merge: 2 x 50                |       100 |  121691 |  121653 |  120193 |
| Merge: 5 x 50                |       250 |  257866 |  257858 |  254004 |
| Merge: 10 x 50               |       500 |  486971 |  487013 |  479169 |
| Merge: 20 x 50               |      1000 |  947314 |  947456 |  931632 |
| Merge: 50 x 50               |      2500 | 2362981 | 2363423 | 2323659 |
| Health: 2 x 50               |       100 |  125523 |  125556 |  123896 |
| Health: 5 x 50               |       250 |  265979 |  266042 |  261688 |
| Health: 10 x 50              |       500 |  503049 |  503162 |  494318 |
| Health: 20 x 50              |      1000 |  980663 |  980876 |  963052 |
| Health: 50 x 50              |      2500 | 2463739 | 2464252 | 2419488 |
| Create: 2 x 50               |       100 |   84372 |   84310 |   82851 |
| Describe: 2 x 50             |       100 |   85762 |   85771 |   84312 |
| Create: 10 x 50              |       500 |  302232 |  302194 |  294359 |
| Describe: 10 x 50            |       500 |  305070 |  305103 |  297268 |
| Create: 50 x 50              |      2500 | 1409462 | 1409544 | 1369829 |
| Describe: 50 x 50            |      2500 | 1419540 | 1419693 | 1379978 |
| Middleware: 1 on linear-100  |       100 |  115358 |  115314 |  113759 |
| Middleware: 2 on linear-100  |       100 |  115551 |  115507 |  113952 |
| Middleware: 5 on linear-100  |       100 |  116163 |  116119 |  114564 |
| Middleware: 10 on linear-100 |       100 |  117464 |  117419 |  115864 |

## Environment

| Setting    |                                   Value |
| ---------- | --------------------------------------: |
| Machine    |           Apple M5 Pro, 15 cores, 48 GB |
| Power mode |                              High power |
| OS         |                              macOS 27.3 |
| Runtime    |                        Node.js v24.22.1 |
| Containers | Docker Desktop 4.103.0 (249122) 29.10.2 |
