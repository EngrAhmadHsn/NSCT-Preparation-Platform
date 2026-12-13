# Hashing

## Core definition and problem solved

Hashing implements a dynamic set (insert, delete, find by key) faster than the `Theta(log n)` comparison lower bound by abandoning comparisons. A **hash function** maps a key universe `U = {0,...,u-1}` into `m` table slots: `h: U -> {0,...,m-1}`. The table has `m = Theta(n)` slots, so its space is linear in the stored items rather than in `u`. Because `m < u`, collisions are unavoidable by the pigeonhole principle; the design problem is to keep collision chains short and to resolve the ones that occur. MIT's 6.006 notes develop exactly this route from direct-access arrays to hash tables ([MIT 6.006 L4](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/resources/mit6_006s20_lec4/)).

## Mechanics

**Collision resolution.** *Chaining* stores all keys hashing to a slot in a secondary structure. If `n` keys are spread over `m` slots, the expected chain length is the load factor `alpha = n/m`; with `m = Theta(n)`, `alpha = O(1)` and operations are constant time in expectation. *Open addressing* stores colliding keys in other array slots, avoiding pointers at the cost of a more delicate analysis ([MIT 6.006 L4](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/resources/mit6_006s20_lec4/)).

**Hash functions.** Division, `h(k) = k mod m`, is a heuristic; `m` should avoid symmetries in the keys, and large primes away from powers of 2 or 10 can be reasonable. The danger is a fixed function: for any fixed `h`, some input set produces a `Theta(n)` chain. The fix is to choose `h` randomly from a universal family, e.g.

```
h_ab(k) = ((a k + b) mod p) mod m,
```

with prime `p > u` and random `a != 0`, `b`. Universality means that for any two distinct keys, `Pr_h[h(k_i) = h(k_j)] <= 1/m`. Linearity of expectation then gives expected chain length `1 + (n-1)/m`, so `alpha = O(1)` implies `O(1)` expected operations ([MIT 6.006 L4](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/resources/mit6_006s20_lec4/)).

**Resizing.** Keep `m = Theta(n)` as `n` changes. Growing by doubling and rebuilding costs `Theta(n)` at insertions `1, 2, 4, ...`, so `n` inserts cost `Theta(n)` total and `O(1)` amortised per insert. Growing by one slot each time instead costs `Theta(n^2)` ([MIT 6.006 L9](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-fall-2011/resources/mit6_006f11_lec09/)). Shrink when the table becomes sparse (for example at `n = m/4`) to preserve space bounds.

## Worked example

Take `m = 5`, keys `12, 22, 7`, and `h(k) = k mod 5`:

```
12 -> 2,  22 -> 2,  7 -> 2
chain at slot 2 = [12, 22, 7], other slots empty
```

All three keys collide, so a lookup inspects three entries. With a universal hash family, a rebuild can choose a different `a, b` and spread those keys, and the expected chain length over the random choice is bounded by `1 + (n-1)/m`, not by the worst-case input.

## Common pitfalls

- Using a fixed hash on adversarial or structured keys; worst-case chains can be linear even if average behaviour looks fine.
- Letting the load factor grow. `O(1)` expected time depends on `m = Theta(n)`, not on hashing alone.
- Forgetting that resizing changes `m` and therefore the hash function; every key must be reinserted.
- Claiming worst-case `O(1)` for chaining. The standard bound is expected (and amortised across resizing), not worst-case.
- Choosing `m` as a power of two with a weak hash. Low-order-bit patterns can correlate keys; use a good mixer or a suitable prime.

## Sources

- [MIT 6.006 L4 — Hashing](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/resources/mit6_006s20_lec4/)
- [MIT 6.006 L9 — Hashing II: Resizing and Karp-Rabin](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-fall-2011/resources/mit6_006f11_lec09/)