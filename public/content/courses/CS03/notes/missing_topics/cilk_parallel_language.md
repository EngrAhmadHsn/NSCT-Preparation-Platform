# Cilk: spawn/sync task parallelism with a work-stealing runtime

## Core idea and the problem it solves

Cilk (MIT, Leiserson's Supertech group; now continued as **OpenCilk**) is a C/C++ language extension plus runtime for *task parallelism* ([OpenCilk](https://www.opencilk.org/)). It solves the problem of expressing fork-join parallelism *without* exposing threads, locks or scheduling policy: the programmer annotates a call with `cilk_spawn` (this call may run concurrently with the code after it) and a block with `cilk_scope`/`cilk_sync` (wait for spawned children), and the runtime schedules the resulting DAG on however many cores exist. The key guarantee is the **serialization property**: deleting every `cilk_spawn` and `cilk_scope` keyword from a correct Cilk program yields a correct, ordinary serial C program — the *serial projection* ([Introduction to Cilk programming](https://www.opencilk.org/doc/tutorials/introduction-to-cilk-programming/)).

## Mechanics

1. **Strands, knots and the DAG.** A *strand* is any instruction sequence with no parallel control structure; a *knot* is where three or more strands meet — a **spawn knot** (one in, two out) or a **sync knot** (two or more in, one out) ([OpenCilk concepts](https://www.opencilk.org/doc/tutorials/opencilk-concepts/)). The program is a DAG of strands. Crucially the DAG depends only on the input, **not** on the processor count, and can be obtained by running the program on one processor.
2. **Work and span.** *Work* T(1) = total processor time = sum of all strand times; *span* T(∞) = critical-path length = most expensive start-to-end path. Two lower bounds follow: the **Work Law** T(P) ≥ T(1)/P and the **Span Law** T(P) ≥ T(∞). *Parallelism* = T(1)/T(∞) estimates how many processors can still give speedup.
3. **Scheduling bound.** Cilk's randomized work stealing achieves the greedy-scheduling bound T(P) ≤ T(1)/P + O(T(∞)), i.e. within a constant factor of optimal for the DAG, and space proportional to P·S(1) rather than exponential in depth. Each worker owns a double-ended deque: it pushes and pops spawned children at the bottom, idle thieves steal from the top — so steals are rare when the DAG is "bushy" and the thief takes the *oldest*, largest subtree.
4. **Semantics of the keywords.** Arguments are evaluated **before** the spawn (serial code), and the spawn creates the child. `cilk_scope { ... }` joins all spawns created inside it. Spawns nest: a spawned function may itself spawn, giving **nested parallelism**.
5. **Reducers.** A `cilk_reducer` variable gives each strand a private view combined by an associative, commutative `reduce` operation; the runtime merges views at sync, so no lock is needed for the classic reduction pattern ([Reducers reference](https://www.opencilk.org/doc/reference/reducers/)).
6. **Tooling.** `Cilkscale` combines the DAG with per-strand timing to report work, span, parallelism and a predicted speedup curve ([OpenCilk doc index](https://www.opencilk.org/doc/)).

## Minimal example

```c
int p_fib(int n) {
    if (n < 2) return n;
    int x = cilk_spawn p_fib(n-1);   // child; parent continues immediately
    int y = p_fib(n-2);              // executes in the parent's strand
    cilk_scope { }                   // implicit sync: wait for x's strand
    return x + y;
}
// deleting cilk_spawn / cilk_scope gives ordinary recursive fib()
```

## Status caveat (important for a 2027 note)

Intel's **Cilk Plus** was the compiler-vendor incarnation; the Cilk+ extensions to C and C++ were **deprecated in GCC 7** and **removed in GCC 8** ([GCC 7 changes](https://gcc.gnu.org/gcc-7/changes.html), [GCC 8 changes](https://gcc.gnu.org/gcc-8/changes.html)). The living implementation is OpenCilk, a Clang/LLVM-based research platform. VU exam answers about Cilk spawn/sync and work stealing remain correct; do not present GCC `-fcilkplus` as current tooling.

## Common pitfalls

- **Spawning below grain size.** A `cilk_spawn` on a call that takes microseconds costs more in stealing overhead than it saves; coarsen the recursion base case.
- **Expecting a specific execution order.** Cilk's schedule is nondeterministic; any correctness argument that depends on a steal happening or not is a bug.
- **Races in the "shared" variables.** `cilk_spawn` gives no memory isolation — use a reducer or restructure.
- **Confusing span with depth.** Span is the *cost-weighted* critical path; a deep but cheap recursion has small span.
- **Assuming unbounded scaling.** Speedup saturates at the parallelism T(1)/T(∞); measure it with Cilkscale before adding cores.

## Sources

- [OpenCilk — project home](https://www.opencilk.org/)
- [OpenCilk — documentation index](https://www.opencilk.org/doc/)
- [OpenCilk — concepts: strands, knots, work, span, parallelism](https://www.opencilk.org/doc/tutorials/opencilk-concepts/)
- [OpenCilk — Introduction to Cilk programming](https://www.opencilk.org/doc/tutorials/introduction-to-cilk-programming/)
- [OpenCilk — Reducers reference](https://www.opencilk.org/doc/reference/reducers/)
- [GCC 7 release notes — Cilk+ extensions deprecated](https://gcc.gnu.org/gcc-7/changes.html)
- [GCC 8 release notes — Cilk+ extensions removed](https://gcc.gnu.org/gcc-8/changes.html)
