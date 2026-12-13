# Page Tables and TLBs

## Core definition and problem solved

A **page table** maps a virtual page number (VPN) to a physical page number (PPN), and a **TLB** (translation lookaside buffer) is a small cache of those mappings. They exist because every instruction and data access needs translation plus a protection check, and walking a page table in DRAM multiplies each reference into several accesses ([MIT 6.823 L9](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l09_add_trans/)). A good VM design must be fast (about one cycle) and space efficient ([MIT 6.823 L9](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l09_add_trans/)).

## Mechanics

**Page table entry (PTE)** holds a present bit, the PPN if the page is resident, the disk page number (DPN) if it is swapped out, and status bits for protection and usage; the OS reloads the **PT base register** whenever the active process changes ([MIT 6.823 L9](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l09_add_trans/)).

**Linear page tables do not scale.** With 32-bit addresses, 4 KB pages and 4-byte PTEs, one user needs `2^20` PTEs = 4 MB of table and 4 GB of swap backing the full space. Larger pages shrink the table but cost internal fragmentation and a larger page-fault penalty. At 64 bits even 1 MB pages would need `2^44` 8-byte PTEs — 35 TB ([MIT 6.823 L9](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l09_add_trans/)). Two alternatives fix this:

- **Hierarchical page table** — a 32-bit VA splits into `p1 | p2 | offset` (10/10/12); the L1 root lives in a processor register and only regions actually in use have instantiated L2 tables ([MIT 6.823 L9](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l09_add_trans/)).
- **Hashed page table** — `hash(VPN, PID)` indexes a table sized 2–3x the number of physical page frames to keep collisions low; PowerPC searches 8 PTEs per slot sequentially and falls back to an alternate hash, all in hardware, with a full software backup table ([MIT 6.823 L10](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l10_vrtl_mem/)).

**TLB.** A TLB hit yields single-cycle translation; a miss forces a page-table walk to refill it. Each entry carries V, R, W, D, tag (VPN) and PPN ([MIT 6.823 L9](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l09_add_trans/)). Typical designs hold 32–128 entries and are fully associative — entries map large pages, so spatial locality across pages is weak and conflicts are likelier; larger TLBs (256–512 entries) are 4–8 way set-associative, with random or FIFO replacement ([MIT 6.823 L9](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l09_add_trans/)).

**TLB miss handling** is either software (MIPS, Alpha: exception, OS walks the tables in a privileged untranslated addressing mode) or hardware (SPARC v8, x86, PowerPC: the MMU walks and reloads). If a data or page-table page is missing during the refill, the MMU gives up and raises a page fault for the *original* instruction ([MIT 6.823 L9](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l09_add_trans/)). Page faults themselves take milliseconds, so they are handled entirely in software with pseudo-LRU page replacement ([MIT 6.823 L10](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l10_vrtl_mem/)).

**In the pipeline** the TLB sits beside the instruction and data caches; TLB misses and protection violations must be restartable exceptions. Latency can be absorbed by slowing the clock, pipelining TLB and cache access, doing them in parallel, or using a virtual-address cache (StrongARM) — one step on a hit, but it must be flushed on a context switch unless ASIDs are in the tags, and it aliases when two virtual pages share one physical page ([MIT 6.823 L10](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l10_vrtl_mem/)).

## Worked example

TLB reach = entries x page size = `64 x 4 KB = 256 KB` of simultaneously mapped address space ([MIT 6.823 L9](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l09_add_trans/)). With a 1-cycle TLB hit, a 0.1% miss rate and a hardware two-level walk costing two 100-cycle memory accesses, translation overhead is `0.001 x 200 = 0.2` cycles per reference — a 20% tax on a 1-cycle access. The TLB, not the page table, is on the critical path.

## Common pitfalls

- Forgetting that a TLB miss is not a page fault: the page may be resident, in which case only the walk is needed.
- Ignoring the *restartability* requirement — the page fault must resume the original instruction, not skip it.
- Assuming a linear page table is viable at 64 bits; even 1 MB pages give a 35 TB table ([MIT 6.823 L9](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l09_add_trans/)).
- Assuming fully associative means "no replacement policy"; TLBs still need random/FIFO eviction and ASID tagging or a flush on context switch.

## Sources

- [MIT 6.823 L9 — Virtual Memory Basics](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l09_add_trans/)
- [MIT 6.823 L10 — Virtual Memory: Part Deux](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l10_vrtl_mem/)
