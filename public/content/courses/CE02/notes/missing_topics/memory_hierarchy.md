# Memory Hierarchy

## Core definition and problem solved

A memory hierarchy is a stack of storage levels ordered by decreasing speed and increasing capacity/cost-per-bit, in which each level caches the contents of the level below it. It exists because no single memory technology is simultaneously large, fast and cheap: the processor–DRAM performance gap grows roughly 50% per year (processors improve ~60%/year, DRAM only ~7%/year), so memory latency, not arithmetic, limits a high-performance CPU ([MIT 6.823 L7](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l07_caches/)). A four-issue superscalar core can execute on the order of 800 instructions in the time of a single cache miss, so raw latency must be hidden rather than tolerated ([MIT 6.823 L7](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l07_caches/)).

## Mechanics

The hierarchy is a pure latency-hiding mechanism, and it works only because reference streams are predictable. Two properties are exploited: **temporal locality** (a referenced location is likely to be referenced again soon, so recently accessed contents are remembered) and **spatial locality** (neighbouring locations are likely to be referenced soon, so data is moved in blocks rather than words) ([MIT 6.823 L7](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l07_caches/)).

Ordering invariants across levels:

- Size: registers << SRAM cache << DRAM; latency: registers << SRAM << DRAM; bandwidth: on-chip >> off-chip ([MIT 6.823 L7](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l07_caches/)).
- The fast level is only useful if the bandwidth demand seen at the slow level is far below what the fast level supplies — "fast mem. effective only if bandwidth requirement at B << A" ([MIT 6.823 L7](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l07_caches/)).
- An access that finds the datum in the fast level is a **hit** (low latency); otherwise it is a **miss** and must be serviced by the next level down.

Control of the hierarchy is split by level. Small/fast storage (registers) is addressed *by the instruction* and is managed by software and compiler; large/slow storage (main memory) is addressed by a *computed* address and the hardware decides residency in a cache hierarchy, with software only supplying hints such as prefetch or "do not cache" ([MIT 6.823 L7](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l07_caches/)).

A typical mid-2000s structure: a multiported register file, split on-chip SRAM L1 instruction and data caches, a large unified on-chip L2, then multiple interleaved DRAM banks — e.g. a 2003 PowerMac G5 with a 64 KB I-cache, 32 KB D-cache and 512 KB unified L2 per 2 GHz core feeding up to 8 GB of DRAM over a 6.4 GB/s bus ([MIT 6.823 L7](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l07_caches/)). Across levels, the **inclusion policy** must be chosen: inclusive caches keep every outer-level line present in the inner cache (so external snoops need only probe the outer level), while exclusive caches let the inner level hold lines absent from the outer level and swap lines on a miss, which increases effective capacity ([MIT 6.823 L8](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l08_caches_2/)).

## Worked example

Little's Law bounds how much of a miss can be overlapped: `Throughput = Number-in-flight / Latency`. With an infinitely fast memory interface, 100 cycles per memory reference and 1 + 0.2 memory references per instruction, sustaining CPI = 1 requires `1.2 x 100 = 120` independent memory operations in flight — hence a 120-entry miss table ([MIT 6.823 L7](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l07_caches/)). Latency alone, not bandwidth, is what forces this much parallelism.

## Common pitfalls

- Confusing bandwidth with latency. Adding DRAM banks raises bandwidth but leaves a single access at ~20 ns per RAS, CAS and precharge step ([MIT 6.823 L7](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l07_caches/)).
- Assuming a bigger fast level always wins. Larger caches and higher associativity reduce misses but raise hit time, and the clock must still be met ([MIT 6.823 L8](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l08_caches_2/)).
- Treating registers as hardware-managed cache. Their addresses come from the instruction encoding; the hardware may only act "behind software's back" for renaming or stack management ([MIT 6.823 L7](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l07_caches/)).
- Ignoring inclusion policy when sizing a two-level cache; an exclusive L2 does not merely extend an inclusive L1.

## Sources

- [MIT 6.823 L7 — Multilevel Memories: Technology](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l07_caches/)
- [MIT 6.823 L8 — Cache (Memory) Performance Optimization](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l08_caches_2/)
