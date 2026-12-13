# Cache Performance

## Core definition and problem solved

Cache performance is quantified by **average memory access time (AMAT)**:

```
AMAT = Hit time + Miss rate x Miss penalty
```

which decomposes the design space into three independently tunable terms ([MIT 6.823 L8](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l08_caches_2/)). The underlying quantity is the **hit ratio** `h`, the fraction of references found in the cache; `1 - h` is the miss ratio, and an access that searches cache and memory in parallel still costs `t_c + (1 - h) t_m` ([MIT 6.823 L7](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l07_caches/)).

## Mechanics

**Miss taxonomy (the 3 Cs)** ([MIT 6.823 L8](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l08_caches_2/)):

- **Compulsory** (cold-start) — first reference to a block; these occur even with an infinite cache.
- **Capacity** — the cache is too small for the working set; these occur even under perfect placement and replacement.
- **Conflict** — collisions forced by the placement strategy; these would not occur with full associativity.

Each parameter moves a different C ([MIT 6.823 L8](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l08_caches_2/)): a larger cache cuts capacity and conflict misses but raises hit time; higher associativity cuts conflict misses up to roughly 4–8 ways but may increase access time; a larger block lowers tag overhead and exploits DRAM burst and wide-bus transfers, but raises the miss penalty and can pollute the cache. The simplest design strategy is "the largest primary cache that does not slow down the clock or add pipeline stages" — though out-of-order and deeply pipelined CPUs make this much less straightforward ([MIT 6.823 L8](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l08_caches_2/)).

**Multilevel accounting** needs three distinct metrics ([MIT 6.823 L8](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l08_caches_2/)): *local* miss rate (misses in a level / accesses to that level), *global* miss rate (misses in a level / CPU memory references) and *misses per instruction*. AMAT is composed recursively with **local** rates.

**Reducing the miss penalty**: deeper cache levels; letting a read miss bypass the write buffer when addresses do not match ([MIT 6.823 L8](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l08_caches_2/)); and prefetching — hardware next-block (Alpha AXP 21064 fetched two blocks per miss), prefetch-on-miss, one-block lookahead, strided prefetch, or software prefetch with a distance `P` ([MIT 6.823 L8](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l08_caches_2/)). Prefetching trades compulsory misses for *timeliness* and *pollution* problems: too late and the miss still stalls, too early and the line is evicted or the bandwidth is wasted ([MIT 6.823 L8](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l08_caches_2/)).

**Compiler restructuring** attacks misses directly: loop interchange improves spatial locality, loop fusion improves temporal locality, and blocking keeps a tile resident ([MIT 6.823 L8](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l08_caches_2/)).

## Worked example

The Alpha 21164 hierarchy: 8 KB direct-mapped L1D at 2-cycle latency (write-through), 96 KB 3-way L2 at 7 cycles (write-back), 8 MB direct-mapped L3 at 15 cycles, DRAM at 60 cycles ([MIT 6.823 L8](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l08_caches_2/)). With local miss rates 10% (L1), 10% (L2), 5% (L3):

```
AMAT(L3) = 15 + 0.05 x 60        = 18.00 cycles
AMAT(L2) =  7 + 0.10 x 18.00     =  8.80 cycles
AMAT(L1) =  2 + 0.10 x  8.80     =  2.88 cycles
```

Global miss rates are 10%, 1% and 0.05%. Note that the L1 miss rate — the largest one — contributes only `0.10 x 7 = 0.7` cycles; almost all of the residual 0.88-cycle penalty is second-order. This is why adding levels is so effective even when individual local miss rates look poor.

## Common pitfalls

- Mixing local and global miss rates inside one AMAT expression. Use local rates per level and nest, or global rates with the full penalty each.
- Assuming a larger block always helps; it lowers tag overhead but raises the miss penalty per miss ([MIT 6.823 L8](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l08_caches_2/)).
- Treating an L1 miss as costing exactly the L2 hit time and ignoring the fraction that goes deeper.
- Forgetting instruction-cache and write-miss costs when converting AMAT into CPI.
- Crediting prefetching with removing misses; it converts compulsory misses into cache/bandwidth pollution if mistimed ([MIT 6.823 L8](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l08_caches_2/)).

## Sources

- [MIT 6.823 L7 — Multilevel Memories: Technology](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l07_caches/)
- [MIT 6.823 L8 — Cache (Memory) Performance Optimization](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l08_caches_2/)
