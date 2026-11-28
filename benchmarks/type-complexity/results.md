# Type complexity

Last run 2026-11-28 · commit 15cc7d33 · load average 3.11 · TS 6, TS 7, tsrs

## Type-check time (ms)

| Scenario                     | TS 6 | TS 7 | tsrs |
| ---------------------------- | ---: | ---: | ---: |
| Linear: 1 type               |  343 |   78 |   44 |
| Linear: 5 types              |  328 |   79 |   45 |
| Linear: 10 types             |  328 |   78 |   45 |
| Linear: 20 types             |  340 |   81 |   46 |
| Linear: 50 types             |  370 |   90 |   48 |
| Linear: 100 types            |  432 |  108 |   52 |
| Branched: 2w x 2d            |  325 |   79 |   44 |
| Branched: 3w x 3d            |  374 |   87 |   48 |
| Branched: 4w x 3d            |  427 |  104 |   50 |
| Branched: 2w x 6d            |  514 |  122 |   54 |
| Blockers: 3 steps            |  336 |   81 |   47 |
| Blockers: 8 steps            |  375 |   92 |   48 |
| Blockers: 15 steps           |  420 |  105 |   52 |
| Blockers: 25 steps           |  497 |  131 |   58 |
| Loop: 5 steps                |  323 |   77 |   46 |
| Loop: 10 steps               |  340 |   80 |   46 |
| Loop: 20 steps               |  349 |   83 |   47 |
| Loop: 50 steps               |  383 |   92 |   48 |
| Merge: 2 x 50                |  428 |  101 |   51 |
| Merge: 5 x 50                |  547 |  137 |   59 |
| Merge: 10 x 50               |  731 |  198 |   74 |
| Merge: 20 x 50               | 1121 |  332 |  108 |
| Merge: 50 x 50               | 2634 |  873 |  240 |
| Health: 2 x 50               |  432 |  104 |   58 |
| Health: 5 x 50               |  549 |  141 |   64 |
| Health: 10 x 50              |  748 |  205 |   78 |
| Health: 20 x 50              | 1150 |  345 |  112 |
| Health: 50 x 50              | 2723 |  906 |  250 |
| Middleware: 1 on linear-100  |  436 |  106 |   53 |
| Middleware: 2 on linear-100  |  435 |  108 |   53 |
| Middleware: 5 on linear-100  |  441 |  108 |   56 |
| Middleware: 10 on linear-100 |  448 |  110 |   53 |

## Instantiations

| Scenario                     | Job types |    TS 6 |    TS 7 |    tsrs |
| ---------------------------- | --------: | ------: | ------: | ------: |
| Linear: 1 type               |         1 |   24932 |   24917 |   25027 |
| Linear: 5 types              |         5 |   27527 |   27512 |   27555 |
| Linear: 10 types             |        10 |   30567 |   30552 |   30510 |
| Linear: 20 types             |        20 |   36647 |   36632 |   36420 |
| Linear: 50 types             |        50 |   54887 |   54872 |   54150 |
| Linear: 100 types            |       100 |   85287 |   85272 |   83700 |
| Branched: 2w x 2d            |         7 |   28776 |   28770 |   28779 |
| Branched: 3w x 3d            |        40 |   49041 |   49104 |   48552 |
| Branched: 4w x 3d            |        85 |   76692 |   76866 |   75549 |
| Branched: 2w x 6d            |       127 |  102396 |  102570 |  100539 |
| Blockers: 3 steps            |        10 |   36150 |   36153 |   36111 |
| Blockers: 8 steps            |        30 |   60800 |   60848 |   60466 |
| Blockers: 15 steps           |        58 |  101358 |  101469 |  100611 |
| Blockers: 25 steps           |        98 |  171538 |  171739 |  170201 |
| Loop: 5 steps                |         6 |   28495 |   28480 |   28506 |
| Loop: 10 steps               |        11 |   31615 |   31600 |   31541 |
| Loop: 20 steps               |        21 |   37855 |   37840 |   37611 |
| Loop: 50 steps               |        51 |   56575 |   56560 |   55821 |
| Merge: 2 x 50                |       100 |   90618 |   90598 |   89131 |
| Merge: 5 x 50                |       250 |  181774 |  181763 |  177911 |
| Merge: 10 x 50               |       500 |  334934 |  334938 |  327111 |
| Merge: 20 x 50               |      1000 |  641238 |  641272 |  625495 |
| Merge: 50 x 50               |      2500 | 1574444 | 1574568 | 1534941 |
| Health: 2 x 50               |       100 |   94051 |   94093 |   92426 |
| Health: 5 x 50               |       250 |  188982 |  189033 |  184681 |
| Health: 10 x 50              |       500 |  348645 |  348711 |  339884 |
| Health: 20 x 50              |      1000 |  668079 |  668175 |  650398 |
| Health: 50 x 50              |      2500 | 1643795 | 1643981 | 1599354 |
| Middleware: 1 on linear-100  |       100 |   85287 |   85272 |   83700 |
| Middleware: 2 on linear-100  |       100 |   85480 |   85465 |   83893 |
| Middleware: 5 on linear-100  |       100 |   86092 |   86077 |   84505 |
| Middleware: 10 on linear-100 |       100 |   87393 |   87377 |   85805 |

## Environment

| Setting    |                                  Value |
| ---------- | -------------------------------------: |
| Machine    |          Apple M5 Pro, 15 cores, 48 GB |
| Power mode |                                 Normal |
| OS         |                           macOS 26.7.3 |
| Runtime    |                       Node.js v24.22.3 |
| Containers | Docker Desktop 4.100.1 (247138) 29.9.3 |
