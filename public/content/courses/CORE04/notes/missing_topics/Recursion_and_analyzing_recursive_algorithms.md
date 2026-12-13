# Recursion and Analyzing Recursive Algorithms

## Core definition and the problem solved

CS301 teaches recursion as a *mechanism*: a function that calls itself on a strictly smaller instance and combines the returned answers. What the handout does not teach is how to *price* it. A recursive routine's cost is not visible in its source text — it is hidden in how many sub-instances it spawns and how much work it does at each level. That cost is expressed as a **recurrence**: an equation relating the running time on size `n` to the running time on smaller sizes plus the local (non-recursive) work, e.g. `T(n) = 2T(n/2) + Θ(n)` for merge sort ([MIT 6.006 S20, Lecture 3](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/resources/mit6_006s20_lec3/)).

The problem solved is turning that equation into an asymptotic bound (`Θ`/`O`) so two algorithms can be compared without running them.

## Mechanics

MIT lists three standard methods for solving a recurrence: **substitution** ("guess a solution, replace with representative function, recurrence holds true"), **recursion tree** ("draw a tree representing the recursive calls and sum computation at nodes"), and the **Master theorem**, described as "a formula to solve many recurrences" ([MIT 6.006 S20, Lecture 3](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/resources/mit6_006s20_lec3/)).

**Substitution (guess-and-verify).** Guess a closed form, substitute it into the recurrence, and check the algebra balances. MIT verifies selection sort's `T(n) = T(n−1) + Θ(n)` with the guess `T(n) = Θ(n²)`: `cn² = Θ(n) + c(n−1)² = c(2n−1) = Θ(n)` ([MIT 6.006 S20, Lecture 3](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/resources/mit6_006s20_lec3/)). The guess is usually obtained from a recursion tree first.

**Recursion tree.** Expand the recurrence into a tree: each node carries the local work, each edge is a sub-call. Then sum by level and add the leaves. Three shapes recur, and MIT 6.006 Fall 2011 Lecture 3 works all three ([MIT 6.006 F11, Lecture 3](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-fall-2011/resources/mit6_006f11_lec03/)):

| Recurrence | Tree shape | Where the work sits | Result |
|---|---|---|---|
| `T(n) = 2T(n/2) + cn` | balanced, `h = 1 + lg n`, `#leaves = n` | equal amount of work at **every** level | `Θ(n lg n)` |
| `T(n) = 2T(n/2) + c` | same tree, constant per node | geometric series `1 + ½ + ¼ + … < 2`; "all the work done at the leaves" | `Θ(n)` |
| `T(n) = 2T(n/2) + cn²` | same tree, cost shrinks fast per level | "all the work done at the root" | `Θ(n²)` |

These are exactly the three regimes the Master theorem tabulates for `T(n) = aT(n/b) + f(n)`, so once you can draw the tree you can read off which case applies without re-deriving it.

**Degenerate (linear) recursion.** When the sub-problem shrinks by a *constant* rather than a *factor*, the tree is a chain, not a balanced tree: `T(n) = T(n−1) + Θ(1)` is "a chain of `n` nodes with `Θ(1)` work per node", `Σ_{i=0}^{n−1} 1 = Θ(n)` ([MIT 6.006 S20, Lecture 3](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/resources/mit6_006s20_lec3/)). The same chain with `Θ(n)` per node (selection sort) gives `Θ(n²)`.

## Minimal worked example

Merge sort's recurrence `T(1) = Θ(1)`, `T(n) = 2T(n/2) + Θ(n)`.

```
level 0 :            cn                 -> cn
level 1 :      cn/2       cn/2          -> cn
level 2 :  cn/4 cn/4   cn/4 cn/4        -> cn
...
level lg n : n leaves, Θ(1) each         -> Θ(n)
```

Depth is `lg n`, every level costs `cn`, so `T(n) = cn · lg n + Θ(n) = Θ(n lg n)` — "equal amount of work done at each level" ([MIT 6.006 F11, Lecture 3](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-fall-2011/resources/mit6_006f11_lec03/)). Substituting the guess `T(n) = Θ(n log n)` confirms it: `cn log n = Θ(n) + 2c(n/2)log(n/2) = cn log 2 = Θ(n)` ([MIT 6.006 S20, Lecture 3](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/resources/mit6_006s20_lec3/)).

## Common pitfalls

- **Forgetting the base case.** The leaf row is real work; MIT counts `#leaves = n` and adds it separately in the `+c` case, where it dominates.
- **Confusing "subtract a constant" with "divide by a constant".** `T(n−1)` gives a chain of height `n`; `T(n/2)` gives height `lg n`. Halving is what makes `Θ(n lg n)` possible.
- **Guessing without a tree.** A substitution proof only *verifies*; it does not find the answer. Draw the tree first.
- **Dropping the recursion cost.** `T(n) = 2T(n/2) + cn` and `T(n) = 2T(n/2) + cn²` have identical call structure and differ by a factor of `lg n` purely from the per-node work.
- **Ignoring stack depth.** Every recursive call consumes a stack frame, so depth is also the space bound; a chain of `n` calls is `Θ(n)` extra space even when the time is fine.

## Sources

- [MIT 6.006 Introduction to Algorithms, Spring 2020 — Lecture 3: Sorting](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/resources/mit6_006s20_lec3/)
- [MIT 6.006 Introduction to Algorithms, Fall 2011 — Lecture 3: Insertion Sort, Merge Sort, Solving Recurrences](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-fall-2011/resources/mit6_006f11_lec03/)
- [MIT 6.006 Introduction to Algorithms, Fall 2011 — Recitation 5: Recursion Trees, Binary Search Trees](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-fall-2011/resources/recitation-5-recursion-trees-binary-search-trees/)
