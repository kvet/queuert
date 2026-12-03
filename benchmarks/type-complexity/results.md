# Type complexity

Last run 2026-12-03 · commit a873f003 · load average 2.96 · TS 6, TS 7, tsrs

## Type-check time (ms)

| Scenario                     | TS 6 | TS 7 | tsrs |
| ---------------------------- | ---: | ---: | ---: |
| Linear: 1 type               |  339 |   78 |   46 |
| Linear: 5 types              |  327 |   80 |   47 |
| Linear: 10 types             |  332 |   81 |   47 |
| Linear: 20 types             |  347 |   83 |   48 |
| Linear: 50 types             |  376 |   94 |   49 |
| Linear: 100 types            |  444 |  109 |   53 |
| Branched: 2w x 2d            |  325 |   80 |   46 |
| Branched: 3w x 3d            |  372 |   91 |   50 |
| Branched: 4w x 3d            |  424 |  104 |   52 |
| Branched: 2w x 6d            |  490 |  122 |   56 |
| Blockers: 3 steps            |  338 |   83 |   47 |
| Blockers: 8 steps            |  374 |   93 |   51 |
| Blockers: 15 steps           |  425 |  108 |   54 |
| Blockers: 25 steps           |  497 |  134 |   58 |
| Loop: 5 steps                |  332 |   80 |   46 |
| Loop: 10 steps               |  335 |   82 |   47 |
| Loop: 20 steps               |  345 |   84 |   48 |
| Loop: 50 steps               |  380 |   94 |   49 |
| Merge: 2 x 50                |  430 |  106 |   53 |
| Merge: 5 x 50                |  548 |  139 |   61 |
| Merge: 10 x 50               |  727 |  201 |   76 |
| Merge: 20 x 50               | 1103 |  327 |  111 |
| Merge: 50 x 50               | 2471 |  847 |  237 |
| Health: 2 x 50               |  431 |  108 |   53 |
| Health: 5 x 50               |  560 |  143 |   62 |
| Health: 10 x 50              |  759 |  210 |   78 |
| Health: 20 x 50              | 1146 |  347 |  112 |
| Health: 50 x 50              | 2562 |  877 |  240 |
| Create: 2 x 50               |  420 |  101 |   52 |
| Describe: 2 x 50             |  436 |  105 |   53 |
| Create: 10 x 50              |  703 |  185 |   77 |
| Describe: 10 x 50            |  717 |  194 |   79 |
| Create: 50 x 50              | 2319 |  757 |  220 |
| Describe: 50 x 50            | 2457 |  816 |  232 |
| Middleware: 1 on linear-100  |  445 |  109 |   53 |
| Middleware: 2 on linear-100  |  449 |  111 |   55 |
| Middleware: 5 on linear-100  |  449 |  111 |   54 |
| Middleware: 10 on linear-100 |  464 |  112 |   54 |

## Instantiations

| Scenario                     | Job types |    TS 6 |    TS 7 |    tsrs |
| ---------------------------- | --------: | ------: | ------: | ------: |
| Linear: 1 type               |         1 |   24959 |   24945 |   25067 |
| Linear: 5 types              |         5 |   27560 |   27546 |   27601 |
| Linear: 10 types             |        10 |   30600 |   30586 |   30556 |
| Linear: 20 types             |        20 |   36680 |   36666 |   36466 |
| Linear: 50 types             |        50 |   54920 |   54906 |   54196 |
| Linear: 100 types            |       100 |   85320 |   85306 |   83746 |
| Branched: 2w x 2d            |         7 |   28809 |   28804 |   28825 |
| Branched: 3w x 3d            |        40 |   49074 |   49138 |   48598 |
| Branched: 4w x 3d            |        85 |   76725 |   76900 |   75595 |
| Branched: 2w x 6d            |       127 |  102429 |  102604 |  100585 |
| Blockers: 3 steps            |        10 |   36183 |   36187 |   36157 |
| Blockers: 8 steps            |        30 |   60833 |   60882 |   60512 |
| Blockers: 15 steps           |        58 |  101391 |  101503 |  100657 |
| Blockers: 25 steps           |        98 |  171571 |  171773 |  170247 |
| Loop: 5 steps                |         6 |   28528 |   28514 |   28552 |
| Loop: 10 steps               |        11 |   31648 |   31634 |   31587 |
| Loop: 20 steps               |        21 |   37888 |   37874 |   37657 |
| Loop: 50 steps               |        51 |   56608 |   56594 |   55867 |
| Merge: 2 x 50                |       100 |   90582 |   90563 |   89106 |
| Merge: 5 x 50                |       250 |  181540 |  181530 |  177682 |
| Merge: 10 x 50               |       500 |  334370 |  334375 |  326542 |
| Merge: 20 x 50               |      1000 |  640014 |  640049 |  624246 |
| Merge: 50 x 50               |      2500 | 1571240 | 1571365 | 1531652 |
| Health: 2 x 50               |       100 |   94220 |   94263 |   92606 |
| Health: 5 x 50               |       250 |  189253 |  189305 |  184957 |
| Health: 10 x 50              |       500 |  349086 |  349153 |  340320 |
| Health: 20 x 50              |      1000 |  668860 |  668957 |  651154 |
| Health: 50 x 50              |      2500 | 1645596 | 1645783 | 1601070 |
| Create: 2 x 50               |       100 |   83983 |   83964 |   82505 |
| Describe: 2 x 50             |       100 |   85382 |   85425 |   83966 |
| Create: 10 x 50              |       500 |  301939 |  301944 |  294109 |
| Describe: 10 x 50            |       500 |  304786 |  304853 |  297018 |
| Create: 50 x 50              |      2500 | 1409649 | 1409774 | 1370059 |
| Describe: 50 x 50            |      2500 | 1419736 | 1419923 | 1380208 |
| Middleware: 1 on linear-100  |       100 |   85320 |   85306 |   83746 |
| Middleware: 2 on linear-100  |       100 |   85513 |   85499 |   83939 |
| Middleware: 5 on linear-100  |       100 |   86125 |   86111 |   84551 |
| Middleware: 10 on linear-100 |       100 |   87426 |   87411 |   85851 |

## Environment

| Setting    |                                  Value |
| ---------- | -------------------------------------: |
| Machine    |          Apple M5 Pro, 15 cores, 48 GB |
| Power mode |                                 Normal |
| OS         |                           macOS 26.7.3 |
| Runtime    |                       Node.js v24.22.3 |
| Containers | Docker Desktop 4.100.1 (247138) 29.9.3 |
