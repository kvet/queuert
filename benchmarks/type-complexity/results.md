# Type complexity

Last run 2026-12-23 · commit 20bd6bf2 · load average 4.65 · TS 6, TS 7, tsrs

## Type-check time (ms)

| Scenario                     | TS 6 | TS 7 | tsrs |
| ---------------------------- | ---: | ---: | ---: |
| Linear: 1 type               |  368 |   72 |   50 |
| Linear: 5 types              |  344 |   72 |   50 |
| Linear: 10 types             |  347 |   73 |   49 |
| Linear: 20 types             |  370 |   77 |   50 |
| Linear: 50 types             |  404 |   80 |   53 |
| Linear: 100 types            |  463 |   90 |   59 |
| Branched: 2w x 2d            |  339 |   72 |   52 |
| Branched: 3w x 3d            |  392 |   79 |   53 |
| Branched: 4w x 3d            |  450 |   88 |   55 |
| Branched: 2w x 6d            |  489 |   97 |   58 |
| Blockers: 3 steps            |  342 |   74 |   49 |
| Blockers: 8 steps            |  378 |   78 |   51 |
| Blockers: 15 steps           |  432 |   86 |   54 |
| Blockers: 25 steps           |  492 |   97 |   58 |
| Loop: 5 steps                |  337 |   73 |   48 |
| Loop: 10 steps               |  343 |   74 |   51 |
| Loop: 20 steps               |  366 |   78 |   50 |
| Loop: 50 steps               |  397 |   82 |   53 |
| Merge: 2 x 50                |  446 |   91 |   55 |
| Merge: 5 x 50                |  573 |  119 |   68 |
| Merge: 10 x 50               |  756 |  163 |   82 |
| Merge: 20 x 50               | 1116 |  261 |  118 |
| Merge: 50 x 50               | 2466 |  596 |  235 |
| Health: 2 x 50               |  461 |   92 |   57 |
| Health: 5 x 50               |  576 |  120 |   69 |
| Health: 10 x 50              |  772 |  170 |   85 |
| Health: 20 x 50              | 1192 |  272 |  124 |
| Health: 50 x 50              | 2532 |  626 |  245 |
| Custom: 2 x 50               |  425 |   85 |   54 |
| Describe: 2 x 50             |  433 |   85 |   54 |
| Custom: 5 x 50               |  536 |  106 |   60 |
| Describe: 5 x 50             |  551 |  106 |   63 |
| Custom: 10 x 50              |  705 |  138 |   75 |
| Describe: 10 x 50            |  720 |  141 |   76 |
| Custom: 20 x 50              | 1041 |  208 |   99 |
| Describe: 20 x 50            | 1124 |  219 |  107 |
| Custom: 50 x 50              | 2392 |  462 |  192 |
| Describe: 50 x 50            | 2492 |  501 |  193 |
| Middleware: 1 on linear-100  |  451 |   89 |   59 |
| Middleware: 2 on linear-100  |  455 |   91 |   57 |
| Middleware: 5 on linear-100  |  454 |   93 |   57 |
| Middleware: 10 on linear-100 |  461 |   94 |   58 |

## Instantiations

| Scenario                     | Job types |    TS 6 |    TS 7 |    tsrs |
| ---------------------------- | --------: | ------: | ------: | ------: |
| Linear: 1 type               |         1 |   26219 |   26254 |   26254 |
| Linear: 5 types              |         5 |   30082 |   30143 |   30143 |
| Linear: 10 types             |        10 |   34572 |   34638 |   34638 |
| Linear: 20 types             |        20 |   43552 |   43628 |   43628 |
| Linear: 50 types             |        50 |   70492 |   70598 |   70598 |
| Linear: 100 types            |       100 |  115392 |  115548 |  115548 |
| Branched: 2w x 2d            |         7 |   31935 |   32001 |   32001 |
| Branched: 3w x 3d            |        40 |   61954 |   62076 |   62076 |
| Branched: 4w x 3d            |        85 |  102951 |  103155 |  103155 |
| Branched: 2w x 6d            |       127 |  140835 |  141081 |  141081 |
| Blockers: 3 steps            |        10 |   37081 |   37151 |   37151 |
| Blockers: 8 steps            |        30 |   62356 |   62446 |   62446 |
| Blockers: 15 steps           |        58 |  103789 |  103907 |  103907 |
| Blockers: 25 steps           |        98 |  175219 |  175377 |  175377 |
| Loop: 5 steps                |         6 |   31461 |   31528 |   31528 |
| Loop: 10 steps               |        11 |   36031 |   36103 |   36103 |
| Loop: 20 steps               |        21 |   45171 |   45253 |   45253 |
| Loop: 50 steps               |        51 |   72591 |   72703 |   72703 |
| Merge: 2 x 50                |       100 |  121725 |  121990 |  121990 |
| Merge: 5 x 50                |       250 |  257900 |  258501 |  258501 |
| Merge: 10 x 50               |       500 |  487005 |  488166 |  488166 |
| Merge: 20 x 50               |      1000 |  947348 |  949629 |  949629 |
| Merge: 50 x 50               |      2500 | 2363015 | 2368656 | 2368656 |
| Health: 2 x 50               |       100 |  125563 |  125828 |  125828 |
| Health: 5 x 50               |       250 |  266019 |  266620 |  266620 |
| Health: 10 x 50              |       500 |  503089 |  504250 |  504250 |
| Health: 20 x 50              |      1000 |  980703 |  982984 |  982984 |
| Health: 50 x 50              |      2500 | 2463779 | 2469420 | 2469420 |
| Custom: 2 x 50               |       100 |   84388 |   84627 |   84627 |
| Describe: 2 x 50             |       100 |   84591 |   84830 |   84830 |
| Custom: 5 x 50               |       250 |  165599 |  166156 |  166156 |
| Describe: 5 x 50             |       250 |  165949 |  166506 |  166506 |
| Custom: 10 x 50              |       500 |  302184 |  303271 |  303271 |
| Describe: 10 x 50            |       500 |  302779 |  303866 |  303866 |
| Custom: 20 x 50              |      1000 |  575338 |  577485 |  577485 |
| Describe: 20 x 50            |      1000 |  576423 |  578570 |  578570 |
| Custom: 50 x 50              |      2500 | 1409094 | 1414421 | 1414421 |
| Describe: 50 x 50            |      2500 | 1411649 | 1416976 | 1416976 |
| Middleware: 1 on linear-100  |       100 |  115392 |  115548 |  115548 |
| Middleware: 2 on linear-100  |       100 |  115585 |  115741 |  115741 |
| Middleware: 5 on linear-100  |       100 |  116197 |  116353 |  116353 |
| Middleware: 10 on linear-100 |       100 |  117498 |  117653 |  117653 |

## Environment

| Setting    |                                   Value |
| ---------- | --------------------------------------: |
| Machine    |           Apple M5 Pro, 15 cores, 48 GB |
| Power mode |                              High power |
| OS         |                              macOS 27.3 |
| Runtime    |                        Node.js v24.22.1 |
| Containers | Docker Desktop 4.103.0 (249122) 29.10.2 |
