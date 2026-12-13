# Cache Organization: Direct-Mapped and Set-Associative

## Core definition and problem solved

A cache stores copies of main-memory blocks in a small, fast SRAM array, indexed by **block number** rather than byte address. The organization question is *where a block may be placed*, which fixes the tag/index/offset split and determines conflict-miss behaviour and hit time. Three placement policies exist, differing only in associativity ([MIT 6.823 L7](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l07_caches/)):

- **Fully associative** — a block may go anywhere; the tag is compared against every entry.
- **Set-associative (n-way)** — the cache is divided into sets of `n` entries; a block may go anywhere in *its* set.
- **Direct-mapped** — `n = 1`, the degenerate case: each block maps to exactly one entry.

In MIT's diagram, block 12 can be placed anywhere in a fully associative cache, anywhere in set 0 (`12 mod 4`) of a 2-way cache, but only into block 4 (`12 mod 8`) of an 8-line direct-mapped cache ([MIT 6.823 L7](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l07_caches/)).

## Mechanics

The processor address is split into three fields, and the split is the whole design ([MIT 6.823 L7](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l07_caches/)):

```
| tag (t bits) | index (k bits) | block offset (b bits) |
```

- `b` low-order bits: `2^b` = block (line) size in bytes; they select the word or byte inside the fetched block.
- `k` bits: `2^k` = number of **sets**; direct-mapped has `2^k` lines, an n-way cache has `n * 2^k` lines.
- `t` remaining high-order bits: stored alongside the data and compared on lookup.

A read is a **hit** iff the entry's valid bit is set *and* its stored tag equals the address tag; the offset field then selects the requested word or byte from the data block. On a miss the block is fetched from the next level and installed, forcing a choice of which entry to evict ([MIT 6.823 L7](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l07_caches/)). The index uses the **lower-order** bits just above the offset so consecutive blocks spread across sets ([MIT 6.823 L7](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l07_caches/)).

Hardware cost of associativity:

- Direct-mapped needs one comparator and one array access, so its hit time `t_c` is the smallest; a set-associative RAM-tag cache reads a tag *and* a data word from every way ([MIT 6.823 L7](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l07_caches/)).
- The energy-efficient fix is a **two-phase** access — read tags, then read data only from the selected way — which doubles L1 latency but is fine for L2 and above ([MIT 6.823 L8](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l08_caches_2/)).
- At very high associativity (e.g. 32-way) tags sit in **content-addressable memory** (Intel XScale), where a tag+comparator bit costs 2–4x the area of a plain RAM-tag bit ([MIT 6.823 L8](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l08_caches_2/)).

## Worked example

4 KB cache, 64-byte blocks, 32-bit byte addresses → `b = 6` offset bits, 64 total lines.

| Organization | Sets `2^k` | Index bits | Tag bits | Address 0x00A0_1234 |
|---|---|---|---|---|
| Direct-mapped | 64 | 6 (bits 11:6) | 20 | line `(addr >> 6) & 0x3F` = 8 |
| 2-way | 32 | 5 (bits 10:6) | 21 | set `(addr >> 6) & 0x1F` = 8, either way |
| Fully associative | 1 | 0 | 26 | any of the 64 lines |

Now take 0x00A0_1234 and 0x00A0_D234. They share bits 11:0 (`0x234`), so both map to direct-mapped **line 8** and differ only in tag bits — an endless evict-each-other conflict. In the 2-way design they still share **set 8**, but there are two ways, so both lines coexist. Any pair that collides in a direct-mapped cache necessarily collides in the same set of an n-way cache, so set-associativity can only remove conflicts, never add them.

## Common pitfalls

- Computing the tag from `32 - k - b` using the *line* count instead of the *set* count; an n-way cache has `n * 2^k` lines but only `2^k` index bits.
- Forgetting the valid bit: an uninitialized entry with a matching tag is not a hit.
- Reading "block size = 2^b bytes" as `2^b` words.
- Assuming high associativity is free. Above roughly 4–8 ways the conflict-miss reduction flattens while access time and area keep rising ([MIT 6.823 L8](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l08_caches_2/)).

## Sources

- [MIT 6.823 L7 — Multilevel Memories: Technology](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l07_caches/)
- [MIT 6.823 L8 — Cache (Memory) Performance Optimization](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l08_caches_2/)
