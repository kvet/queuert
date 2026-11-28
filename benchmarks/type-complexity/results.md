# Type complexity

Last run 2026-11-28 · commit 407f6bc3 · load average 6.58 · TS 6, TS 7, tsrs

## Type-check time (ms)

| Scenario                     | TS 6 | TS 7 | tsrs |
| ---------------------------- | ---: | ---: | ---: |
| Linear: 1 type               |  333 |   78 |   46 |
| Linear: 5 types              |  333 |   80 |   47 |
| Linear: 10 types             |  339 |   81 |   47 |
| Linear: 20 types             |  355 |   83 |   50 |
| Linear: 50 types             |  388 |   93 |   48 |
| Linear: 100 types            |  454 |  110 |   53 |
| Branched: 2w x 2d            |  331 |   81 |   47 |
| Branched: 3w x 3d            |  377 |   90 |   49 |
| Branched: 4w x 3d            |  431 |  105 |   52 |
| Branched: 2w x 6d            |  507 |  123 |   57 |
| Blockers: 3 steps            |  346 |   83 |   50 |
| Blockers: 8 steps            |  385 |   95 |   50 |
| Blockers: 15 steps           |  436 |  111 |   54 |
| Blockers: 25 steps           |  519 |  135 |   58 |
| Loop: 5 steps                |  332 |   80 |   46 |
| Loop: 10 steps               |  337 |   80 |   46 |
| Loop: 20 steps               |  344 |   85 |   47 |
| Loop: 50 steps               |  391 |   94 |   50 |
| Merge: 2 x 50                |  439 |  105 |   52 |
| Merge: 5 x 50                |  562 |  140 |   61 |
| Merge: 10 x 50               |  745 |  201 |   76 |
| Merge: 20 x 50               | 1110 |  334 |  107 |
| Merge: 50 x 50               | 2526 |  844 |  236 |
| Health: 2 x 50               |  431 |  106 |   52 |
| Health: 5 x 50               |  562 |  143 |   63 |
| Health: 10 x 50              |  755 |  210 |   77 |
| Health: 20 x 50              | 1140 |  346 |  113 |
| Health: 50 x 50              | 2604 |  882 |  245 |
| Middleware: 1 on linear-100  |  441 |  107 |   53 |
| Middleware: 2 on linear-100  |  444 |  109 |   55 |
| Middleware: 5 on linear-100  |  450 |  109 |   53 |
| Middleware: 10 on linear-100 |  455 |  114 |   55 |

## Instantiations

| Scenario                     | Job types |    TS 6 |    TS 7 |    tsrs |
| ---------------------------- | --------: | ------: | ------: | ------: |
| Linear: 1 type               |         1 |   25029 |   25015 |   25137 |
| Linear: 5 types              |         5 |   27633 |   27619 |   27674 |
| Linear: 10 types             |        10 |   30673 |   30659 |   30629 |
| Linear: 20 types             |        20 |   36753 |   36739 |   36539 |
| Linear: 50 types             |        50 |   54993 |   54979 |   54269 |
| Linear: 100 types            |       100 |   85393 |   85379 |   83819 |
| Branched: 2w x 2d            |         7 |   28882 |   28877 |   28898 |
| Branched: 3w x 3d            |        40 |   49147 |   49211 |   48671 |
| Branched: 4w x 3d            |        85 |   76798 |   76973 |   75668 |
| Branched: 2w x 6d            |       127 |  102502 |  102677 |  100658 |
| Blockers: 3 steps            |        10 |   36256 |   36260 |   36230 |
| Blockers: 8 steps            |        30 |   60906 |   60955 |   60585 |
| Blockers: 15 steps           |        58 |  101464 |  101576 |  100730 |
| Blockers: 25 steps           |        98 |  171644 |  171846 |  170320 |
| Loop: 5 steps                |         6 |   28601 |   28587 |   28625 |
| Loop: 10 steps               |        11 |   31721 |   31707 |   31660 |
| Loop: 20 steps               |        21 |   37961 |   37947 |   37730 |
| Loop: 50 steps               |        51 |   56681 |   56667 |   55940 |
| Merge: 2 x 50                |       100 |   90654 |   90635 |   89178 |
| Merge: 5 x 50                |       250 |  181612 |  181602 |  177754 |
| Merge: 10 x 50               |       500 |  334442 |  334447 |  326614 |
| Merge: 20 x 50               |      1000 |  640086 |  640121 |  624318 |
| Merge: 50 x 50               |      2500 | 1571312 | 1571437 | 1531724 |
| Health: 2 x 50               |       100 |   94289 |   94332 |   92675 |
| Health: 5 x 50               |       250 |  189322 |  189374 |  185026 |
| Health: 10 x 50              |       500 |  349155 |  349222 |  340389 |
| Health: 20 x 50              |      1000 |  668929 |  669026 |  651223 |
| Health: 50 x 50              |      2500 | 1645665 | 1645852 | 1601139 |
| Middleware: 1 on linear-100  |       100 |   85393 |   85379 |   83819 |
| Middleware: 2 on linear-100  |       100 |   85586 |   85572 |   84012 |
| Middleware: 5 on linear-100  |       100 |   86198 |   86184 |   84624 |
| Middleware: 10 on linear-100 |       100 |   87499 |   87484 |   85924 |

## Environment

| Setting    |                                  Value |
| ---------- | -------------------------------------: |
| Machine    |          Apple M5 Pro, 15 cores, 48 GB |
| Power mode |                                 Normal |
| OS         |                           macOS 26.7.3 |
| Runtime    |                       Node.js v24.22.3 |
| Containers | Docker Desktop 4.100.1 (247138) 29.9.3 |
