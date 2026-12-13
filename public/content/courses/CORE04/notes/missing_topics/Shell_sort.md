# Shell Sort

## Core definition and the problem solved

Shell sort is "the first diminishing increment sort": on each pass `i` sets of `n/i` items are sorted, typically with insertion sort, and on each succeeding pass `i` is reduced until it is `1` for the last pass ([NIST DADS — shell sort](https://xlinux.nist.gov/dads/HTML/shellsort.html)).

The problem it solves is insertion sort's weakness on badly ordered input. Insertion sort moves an element toward its final position one adjacent slot at a time, so a small value at the far end costs `Θ(n)` swaps; overall the worst case is `Θ(n²)` ([MIT 6.006 S20, Lecture 3](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/resources/mit6_006s20_lec3/)). Shell sort first sorts elements `gap` positions apart, so long-distance moves happen in the early cheap passes and by the time `gap = 1` the array is nearly sorted. It is *in-place*: `O(1)` extra space, unlike merge sort's `Θ(n)` buffer.

## Mechanics

Let `A[0..n-1]` be the array and `h` the current gap.

1. For `i = h, h+1, …, n-1`: save `key = A[i]`, slide `A[i-h], A[i-2h], …` right while they are larger than `key`, and drop `key` into the hole. This is insertion sort restricted to one of the `h` interleaved sub-sequences.
2. Reduce `h` and repeat.
3. The final pass uses `h = 1`, ordinary insertion sort over the whole array — this is what guarantees correctness regardless of the earlier gaps.

**Invariant.** After the pass with gap `h`, every `h`-spaced sub-sequence is sorted, i.e. `A[i] ≤ A[i+h]` for all valid `i`. A later, smaller gap never destroys this, and at `h = 1` the invariant becomes "`A` is sorted".

**Choosing the gaps.** NIST stresses that "a good series of `i` values is important to efficiency", recommends `2^k + 1, …, 9, 5, 3, 1` with "the first increment no more than `N/3`", and notes Knuth's analysis as algorithm 5.2.1D in *The Art of Computer Programming*, vol. 3 ([NIST DADS — shell sort](https://xlinux.nist.gov/dads/HTML/shellsort.html)). Because the last pass is insertion sort, Shell sort is never asymptotically worse than `Θ(n²)`; how much better it gets depends entirely on the gap sequence. Contrast with comb sort, which only *bubbles* one pass per gap, whereas "Shell sort completely sorts each set" ([NIST DADS — shell sort](https://xlinux.nist.gov/dads/HTML/shellsort.html)).

## Minimal worked example

`A = [8, 3, 7, 9, 2, 5, 1, 6, 4]`, `n = 9`, so the first gap is `3` (no more than `n/3`).

```
gap = 3   sub-sequences  (0,3,6)=8,9,1   (1,4,7)=3,2,6   (2,5,8)=7,5,4
          after sorting  (0,3,6)=1,8,9   (1,4,7)=2,3,6   (2,5,8)=4,5,7
          A = [1, 2, 4, 8, 3, 5, 9, 6, 7]

gap = 1   plain insertion sort, but the array is already almost ordered
          3 moves past 8,4      -> [1,2,3,4,8,5,9,6,7]
          5 moves past 8        -> [1,2,3,4,5,8,9,6,7]
          6 moves past 9,8      -> [1,2,3,4,5,6,8,9,7]
          7 moves past 9,8      -> [1,2,3,4,5,6,7,8,9]
```

A plain insertion sort on the original array must walk `1` and `2` from the right-hand side past five or six elements each; after the `gap = 3` pass those inversions are already gone.

## Common pitfalls

- **Stopping before `h = 1`.** Without the final unit gap the array is only `h`-sorted. `h = 1` is mandatory.
- **Generating a gap sequence that misses `1`.** A careless `h = h/3` on small `n` can jump from `2` to `0` and skip the final pass — always force the last gap to `1`.
- **Assuming a fixed complexity.** There is no single `Θ` bound for Shell sort; it is a family parameterised by the increment sequence, which is why NIST makes gap choice the headline caveat.
- **Sorting the wrong sub-sequences.** The inner loop must step by `h`, not by `1`; stepping by `1` degrades silently into insertion sort.
- **Breaking stability.** Gap-based movement can reorder equal keys, so Shell sort is not stable.
- **Using it for huge `n` when a library sort is available.** `std::sort` is a hybrid introsort and is the right default in practice ([cppreference — std::sort](https://en.cppreference.com/cpp/algorithm/sort)).

## Sources

- [NIST Dictionary of Algorithms and Data Structures — shell sort](https://xlinux.nist.gov/dads/HTML/shellsort.html)
- [MIT 6.006 Introduction to Algorithms, Spring 2020 — Lecture 3: Sorting](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/resources/mit6_006s20_lec3/)
- [cppreference — std::sort](https://en.cppreference.com/cpp/algorithm/sort)
