# Multicore Processors and Cache Coherence

## Core definition and problem solved

A **multicore processor** places multiple CPU cores on one chip, each with private state and typically private L1/L2 caches over a shared memory. It exploits thread-level parallelism: independent instruction streams execute concurrently instead of relying only on ILP inside one core. The cost is that a location can have several cached copies. **Cache coherence** is the hardware protocol that keeps those copies from diverging: MIT states the two requirements as (1) only one processor at a time has write permission for a location, and (2) no processor can load a stale copy after a write ([MIT 6.823 L17](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l17_cc/)).

## Mechanics

The standard implementation is **write-invalidate**. Before a write, the protocol invalidates copies in other caches; a read that finds the dirty copy in another cache forces that copy to be supplied or written back before the read completes ([MIT 6.823 L18](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l18_ccprotocols/)). Each cache line carries coherence state:

- **MSI**: Modified (dirty, sole copy), Shared (clean, possibly replicated), Invalid (unusable).
- **MESI** adds Exclusive (clean, sole copy), so a read-exclusive followed by a write can become Modified without another bus transaction ([MIT 6.823 L17](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l17_cc/)).

**Snooping protocols** suit bus-based SMPs: every cache snooper watches requests. A read request acts as a writeback request to a cache holding dirty data; an exclusive/read-for-ownership request acts as an invalidate or flush ([MIT 6.823 L19](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l19_snoopy_prot/)). Broadcasting is simple, but bus bandwidth and snoop traffic limit scaling. **Directory protocols** avoid broadcast: a home directory records which caches hold each block, using sibling state (Exclusive/Shared) and child state (`W(id)` for a writable child, `R(dir)` for the set of readers), then sends point-to-point requests only to sharers ([MIT 6.823 L18](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l18_ccprotocols/)). With hierarchical caches, inclusion (an L1 line is also present in its parent L2) lets an L2 invalidation imply L1 invalidation ([MIT 6.823 L17](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l17_cc/)).

Coherence is per address, not a complete memory-ordering model. Blocking caches with one outstanding request plus coherence support sequential consistency; non-blocking caches with multiple concurrent requests require a relaxed model ([MIT 6.823 L18](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l18_ccprotocols/)).

## Worked example

Initially `x = 0` in memory; cores P1 and P2 read it, so both hold `S` copies. P1 writes `x = 1`:

1. P1 issues an exclusive/read-for-ownership request.
2. P2's snooper invalidates its line (`S -> I`) and acknowledges.
3. P1's line becomes `M`; memory is now stale.
4. P2 reads `x`: its miss is broadcast, P1 intervenes and supplies the dirty block (or writes it back), and both end in `S` with value 1.

If P1 and P2 instead update **different words in the same cache block**, the block still ping-pongs between owners. That is **false sharing**, a performance bug even though coherence remains correct ([MIT 6.823 L17](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l17_cc/)).

## Common pitfalls

- Confusing coherence with consistency. Coherence orders accesses to one address; it does not by itself order accesses to different addresses.
- Treating an atomic read-modify-write as one bus operation. A locked bus transaction is expensive; load-reserve/store-conditional avoids holding the bus and reduces cache ping-pong ([MIT 6.823 L17](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l17_cc/)).
- Ignoring false sharing in per-thread counters or flags placed in one cache line.
- Assuming snooping scales to large core counts. Broadcast traffic and bus arbitration motivate directories.
- Spinning with an atomic swap on a mutex. Read non-atomically first and swap only when it appears free to cut invalidations ([MIT 6.823 L17](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l17_cc/)).

## Sources

- [MIT 6.823 L17 — Sequential Consistency and Cache Coherence Protocols](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l17_cc/)
- [MIT 6.823 L18 — Cache Coherence Protocols for Sequential Consistency](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l18_ccprotocols/)
- [MIT 6.823 L19 — Snoopy Protocols](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l19_snoopy_prot/)