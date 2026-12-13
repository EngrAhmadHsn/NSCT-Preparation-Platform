# Replacement and Write Policies

## Core definition and problem solved

Placement decides *where* a block may live; a **replacement policy** decides *which* resident block is evicted when the target set is full, and a **write policy** decides *when* a modified block reaches main memory and *whether* a store that misses allocates a line. Without them a set-associative cache cannot service a miss, and without a write policy the cache and memory would hold contradictory data ([MIT 6.823 L7](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l07_caches/)).

## Mechanics

**Replacement** only applies to associative caches — a direct-mapped cache has no choice. Candidates ([MIT 6.823 L7](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l07_caches/)):

- **Random** — cheapest state, no tracking.
- **Least Recently Used (LRU)** — evicts the block untouched for longest. LRU state must be updated on *every* access, so true LRU is practical only for small sets (2-way); a **pseudo-LRU binary tree** is the usual substitute for 4–8 ways.
- **FIFO / round-robin** — evicts the oldest-installed block; used in highly associative caches.
- **NLRU (not least recently used)** — FIFO with an exemption for the most recently used block.

Replacement is a *second-order* effect on performance compared with cache size and block size ([MIT 6.823 L7](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l07_caches/)). A small fully-associative **victim cache** (HP 7200: 4 blocks behind a direct-mapped L1) gives direct-mapped hit time with fewer conflict misses: on an L1 miss, probe the victim cache; on a hit, swap the line with the one just evicted from L1 ([MIT 6.823 L8](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l08_caches_2/)).

**Write policy on a hit** ([MIT 6.823 L7](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l07_caches/)):

- **Write-through** — update cache *and* memory. More traffic, but it simplifies cache coherence.
- **Write-back** — update only the cache; memory is written when the block is evicted. A per-block **dirty bit** further cuts traffic by skipping clean evictions.

**Write policy on a miss**:

- **No write allocate** — the store goes straight to memory; the block is not installed.
- **Write allocate** (fetch-on-write) — the block is fetched and installed, then written.

Two combinations dominate real hardware: *write-through + no write allocate*, and *write-back + write allocate* ([MIT 6.823 L7](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l07_caches/)).

**Write hit time** is a separate problem. A naive store needs two cycles in the memory stage — one for the tag check, one for the data write. Fixes: a data RAM that reads and writes in one cycle and restores the old value on a tag miss; CAM-tag caches whose word line is enabled only on a hit; or pipelining the write, holding store data in a buffer and writing it into the data array during the *next* store's tag check ([MIT 6.823 L8](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l08_caches_2/)). The write buffer must also be handled on read misses: either wait for it to drain, or compare its addresses against the missing read address and let the read proceed when there is no match ([MIT 6.823 L8](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l08_caches_2/)).

## Worked example

A loop stores to the same 64-byte block 100 times, then moves on.

| Policy | Memory writes | Dirty bit at eviction |
|---|---|---|
| Write-through, no write allocate | 100 | n/a (block never installed) |
| Write-back, write allocate | 1 | set on the first store, cleared after writeback |

Write-back cuts the traffic 100x here, at the cost of one dirty bit per line, a writeback path and a coherence protocol that must locate dirty owners.

## Common pitfalls

- Claiming LRU for a high-associativity cache. Exact LRU is infeasible beyond 2-way; assume pseudo-LRU or FIFO ([MIT 6.823 L7](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l07_caches/)).
- Treating write-back and write allocate as the same decision. They are independent axes; mixing write-back with no write allocate is legal, just unusual.
- Ignoring the write buffer when reasoning about RAW ordering: a read that bypasses queued writes must first be address-compared ([MIT 6.823 L8](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l08_caches_2/)).
- Assuming write-through is always simpler. It is simpler for coherence, but it needs a write buffer or it stalls the pipeline on every store.

## Sources

- [MIT 6.823 L7 — Multilevel Memories: Technology](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l07_caches/)
- [MIT 6.823 L8 — Cache (Memory) Performance Optimization](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l08_caches_2/)
