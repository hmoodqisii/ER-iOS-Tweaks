# Performance

Measured on the Linux mock bridge, Node v24.24.0, 2027-01-01. This is not an iPhone.

Budgets that fail the run: tick p95 ≤ 2.5 ms, tick max ≤ 12 ms, boot ≤ 80 ms, panic leaves 0 timers and 0 attached overlay views, 20 s simulated long run heap growth ≤ 30 MB, package < 2 MB.

Result on this Power Saver run: **145 / 145 passed**. Worst tick p95 among the original 28 stayed in the same budget. `er-power-saver` tick p95 was **0.140 ms**. Package size **20175 bytes**.

| Package | Bytes | Boot ms | Tick p95 ms | Tick max ms | Max bridge calls | Heap growth MB |
|---|---:|---:|---:|---:|---:|---:|
| er-charge-brew | 27654 | 1.29 | 0.028 | 0.111 | 5 | 0.00 |
| er-island-eyes | 21633 | 0.86 | 0.036 | 0.047 | 14 | 0.02 |
| er-screen-falcon | 24822 | 0.89 | 0.021 | 0.040 | 13 | 0.01 |
| er-mischief-goose | 24546 | 0.95 | 0.004 | 0.006 | 2 | 0.01 |
| er-icon-pinball | 22226 | 0.88 | 0.004 | 0.019 | 4 | 0.01 |
| er-dragon-egg | 23856 | 0.84 | 0.018 | 0.053 | 5 | 0.00 |
| er-dock-aquarium | 21041 | 0.84 | 0.048 | 0.262 | 32 | 0.05 |
| er-mini-drummer | 21330 | 0.79 | 0.010 | 0.012 | 4 | 0.00 |
| er-tiny-builders | 21570 | 0.84 | 0.033 | 0.036 | 15 | 0.01 |
| er-music-island | 21198 | 0.78 | 0.016 | 0.020 | 10 | 0.00 |
| er-island-portal | 21760 | 0.88 | 0.005 | 0.008 | 2 | 0.01 |
| er-desert-scene | 21397 | 0.83 | 0.208 | 0.208 | 24 | 0.00 |
| er-dock-garden | 24862 | 0.85 | 0.116 | 0.116 | 14 | 0.01 |
| er-lantern-lock | 20731 | 0.82 | 0.416 | 0.416 | 16 | 0.00 |
| er-magic-touch | 20896 | 0.88 | 0.007 | 0.012 | 2 | 0.00 |
| er-pocket-weather | 20770 | 0.81 | 0.039 | 0.050 | 38 | -0.12 |
| er-focus-dallah | 22754 | 0.83 | 0.082 | 0.082 | 3 | 0.01 |
| er-water-buddy | 21682 | 1.13 | 0.072 | 0.072 | 3 | 0.01 |
| er-battery-face | 21778 | 0.84 | 0.221 | 0.221 | 12 | 0.00 |
| er-decision-wheel | 21681 | 0.84 | 0.005 | 0.020 | 4 | 0.01 |
| er-creator-stage | 20757 | 0.81 | 0.006 | 0.007 | 2 | 0.00 |
| er-icon-dance | 19930 | 0.84 | 0.005 | 0.011 | 2 | 0.00 |
| er-shadow-thief | 20988 | 0.82 | 0.006 | 0.018 | 2 | 0.01 |
| er-sneaky-stickers | 20951 | 1.06 | 0.054 | 0.054 | 2 | 0.00 |
| er-date-catch | 22453 | 1.04 | 0.007 | 0.019 | 4 | 0.01 |
| er-bubble-pop | 21591 | 1.18 | 0.006 | 0.009 | 2 | 0.01 |
| er-star-memory | 21841 | 1.17 | 0.065 | 0.065 | 2 | 0.00 |
| er-pixel-snake | 22682 | 1.23 | 0.006 | 0.007 | 2 | 0.01 |
| er-power-saver | 20175 | 1.17 | 0.140 | 0.140 | 20 | -0.20 |

Heat, battery drain, and real SpringBoard timing still need a phone.
