# Type complexity

Last run 2026-12-03 · commit a3aeb473 · load average 4.49 · TS 6, TS 7, tsrs

## Type-check time (ms)

| Scenario                     | TS 6 | TS 7 | tsrs |
| ---------------------------- | ---: | ---: | ---: |
| Linear: 1 type               |  498 |  110 |   67 |
| Linear: 5 types              |  507 |  114 |   66 |
| Linear: 10 types             |  491 |  116 |   67 |
| Linear: 20 types             |  545 |  132 |   67 |
| Linear: 50 types             |  577 |  140 |   70 |
| Linear: 100 types            |  696 |  156 |   78 |
| Branched: 2w x 2d            |  486 |  119 |   68 |
| Branched: 3w x 3d            |  572 |  129 |   71 |
| Branched: 4w x 3d            |  642 |  154 |   73 |
| Branched: 2w x 6d            |  744 |  179 |   80 |
| Blockers: 3 steps            |  498 |  118 |   68 |
| Blockers: 8 steps            |  570 |  133 |   70 |
| Blockers: 15 steps           |  671 |  154 |   77 |
| Blockers: 25 steps           |  799 |  194 |   86 |
| Loop: 5 steps                |  516 |  113 |   66 |
| Loop: 10 steps               |  501 |  113 |   68 |
| Loop: 20 steps               |  529 |  119 |   68 |
| Loop: 50 steps               |  584 |  134 |   71 |
| Merge: 2 x 50                |  653 |  149 |   77 |
| Merge: 5 x 50                |  833 |  200 |   87 |
| Merge: 10 x 50               | 1126 |  286 |  112 |
| Merge: 20 x 50               | 1685 |  481 |  156 |
| Merge: 50 x 50               | 3740 | 1226 |  342 |
| Health: 2 x 50               |  645 |  152 |   76 |
| Health: 5 x 50               |  830 |  202 |   88 |
| Health: 10 x 50              | 1114 |  299 |  115 |
| Health: 20 x 50              | 1673 |  496 |  161 |
| Health: 50 x 50              | 3838 | 1275 |  357 |
| Create: 2 x 50               |  620 |  142 |   76 |
| Describe: 2 x 50             |  640 |  149 |   78 |
| Create: 10 x 50              | 1075 |  265 |  106 |
| Describe: 10 x 50            | 1097 |  283 |  108 |
| Create: 50 x 50              | 3580 | 1103 |  320 |
| Describe: 50 x 50            | 3639 | 1183 |  341 |
| Middleware: 1 on linear-100  |  701 |  159 |   78 |
| Middleware: 2 on linear-100  |  692 |  156 |   75 |
| Middleware: 5 on linear-100  |  705 |  158 |   78 |
| Middleware: 10 on linear-100 |  690 |  159 |   77 |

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
| Power mode |                              Low power |
| OS         |                           macOS 26.7.3 |
| Runtime    |                       Node.js v24.22.3 |
| Containers | Docker Desktop 4.100.1 (247138) 29.9.3 |
