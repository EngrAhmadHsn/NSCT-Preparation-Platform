# Radix Sort

## Core definition and the problem solved

Radix sort is "a multiple pass distribution sort algorithm that distributes each item to a bucket according to part of the item's key beginning with the least significant part of the key"; after each pass the items are collected from the buckets in order, then redistributed according to the next most significant part ([NIST DADS — radix sort](https://xlinux.nist.gov/dads/HTML/radixsort.html)).

The problem it solves is the comparison-sort wall. Any comparison-based algorithm decides between a constant number of alternatives per step, so its decision tree is binary; it needs at least `n!` leaves for `n` inputs, its height is `Ω(log n!)`, and `log(n!) ≥ log((n/2)^{n/2}) = Ω(n log n)` — therefore "merge sort is optimal in comparison model" ([MIT 6.006 S20, Lecture 5](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/resources/mit6_006s20_lec5/)). Radix sort escapes the bound by not comparing keys at all: it *indexes* by key digits. That is only possible when keys are bounded integers (or fixed-length tuples of them), which is why the lecture opens by asking "can we exploit a direct access array to sort faster?" ([MIT 6.006 S20, Lecture 5](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/resources/mit6_006s20_lec5/)).

## Mechanics

**The pass primitive: counting sort.** Counting sort assumes keys are non-negative integers with `u = 1 + max key`. It builds a direct-access array of `u` chains, appends each item to the chain at `D[x.key]` (append preserves insertion order, hence **stability**), then reads the chains out in index order. Cost `O(n)` to find `u`, `O(u)` to build and scan the array, `O(n)` to distribute — total `Θ(n + u)` ([MIT 6.006 S20, Lecture 5](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/resources/mit6_006s20_lec5/)).

**The radix idea: tuple sort, least significant first.** Split each key into `c` base-`b` digits. Sort on digit `c` first, then `c−1`, …, then digit `1` (most significant) last. Each pass is a counting sort on one digit. This only works because the primitive is stable: "stability ensures previous sorts stay sorted" ([MIT 6.006 S20, Lecture 5](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/resources/mit6_006s20_lec5/)).

**Bounds.** With base `n`, every key `< n^c` has at most `c = log_n(u)` digits; building the digit tuples costs `O(nc)`, and the `c` counting-sort passes cost `O(cn)` each, so the total is `O(cn)` — linear `O(n)` when `c` is constant ([MIT 6.006 S20, Lecture 5](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/resources/mit6_006s20_lec5/)). MIT's summary table lists radix sort as `O(n + n log_n(u))`, **not in-place**, **stable** ([MIT 6.006 S20, Lecture 5](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/resources/mit6_006s20_lec5/)).

**Linked-list variant.** NIST notes radix sort "can be particularly effective on a linked list": keep one linked list per bucket and, at the end of a pass, "sew" the lists together by pointing each tail at the next head — no copying at all ([NIST DADS — radix sort](https://xlinux.nist.gov/dads/HTML/radixsort.html)).

## Minimal worked example

NIST's own example. Keys `34, 12, 42, 32, 44, 41, 34, 11, 32, 23`; four buckets `B1..B4` for the four digits.

```
pass 1 (least significant digit)
  B1: 41 11        B2: 12 42 32 32        B3: 23        B4: 34 44 34
  collect in order -> 41 11 12 42 32 32 23 34 44 34

pass 2 (most significant digit)
  B1: 11 12        B2: 23        B3: 32 32 34 34        B4: 41 42 44
  collect in order -> 11 12 23 32 32 34 34 41 42 44
```

Note the two `34`s and the two `32`s keep their input order — the stability that makes pass 2 sufficient. A two-digit key with base `n ≥ 10` needs `c = 2` passes, i.e. `O(2n)`.

## Common pitfalls

- **Passing most-significant-digit first.** MSD order requires a recursive sub-sort per bucket; the simple LSD loop relies on the reverse order plus stability.
- **Using a non-stable inner sort.** Quicksort or selection sort as the digit pass destroys the ordering established by earlier passes and the result is wrong, not merely slower.
- **Forgetting `u` dominates when it is huge.** Counting sort is `Θ(n + u)`; if keys are 64-bit random numbers, `u` is astronomically larger than `n` and radix sort loses to merge sort. The gain exists only when `u = O(n^c)` for small `c`.
- **Ignoring negative keys.** The MIT algorithm assumes non-negative keys; either shift all keys by a constant offset first or handle the sign as a separate leading digit.
- **Believing it is in-place.** MIT marks radix sort and counting sort "N" for in-place: the bucket structure costs `Θ(n + u)` auxiliary space.
- **Confusing it with bucket sort.** Radix sort buckets by *digit value* (one bucket per digit, like counting sort); bucket sort buckets by an *interpolation of the whole key* into a range.

## Sources

- [NIST Dictionary of Algorithms and Data Structures — radix sort](https://xlinux.nist.gov/dads/HTML/radixsort.html)
- [MIT 6.006 Introduction to Algorithms, Spring 2020 — Lecture 5: Linear Sorting](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/resources/mit6_006s20_lec5/)
