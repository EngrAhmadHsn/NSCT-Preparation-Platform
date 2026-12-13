# String Matching

## Core definition and problem solved

The string-matching problem is: given pattern `P` of length `m` and text `T` of length `n`, find occurrences of `P` as a contiguous substring of `T`. It underlies search in editors, `grep`, DNA sequence analysis and intrusion detection. The naive algorithm checks every alignment `i = 0..n-m` with an `O(m)` character comparison, giving `O((n-m+1)m)` worst-case time, which is quadratic when `m ~ n/2`. The goal is to preprocess `P` or use fingerprints so the search runs in linear or near-linear time.

## Mechanics

**Karp-Rabin (rolling hash).** Treat a string as a base-`a` number and hash it modulo a prime `p`. Compare `h(P)` with the hash of each text window; on a hash hit, verify characters to rule out a false match ([MIT 6.006 L9](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-fall-2011/resources/mit6_006f11_lec09/)). A direct recomputation costs `O(m)` per window, but a rolling hash updates in `O(1)`:

```
append(c):  u <- (u*a + ord(c)) mod p
skip(c):    u <- (u - ord(c)*a^(|x|-1)) mod p
```

The search builds the pattern hash and first window in `O(m)`, then slides across `T`; expected time is `O(m + n)` with verification, because a random collision is unlikely. The algorithm can also report all matches rather than stopping at the first.

**Knuth-Morris-Pratt (KMP).** KMP never moves the text pointer backwards. It preprocesses `P` in `O(m)` to build a prefix table `pi`, where `pi[i]` is the length of the longest proper prefix of `P[0..i]` that is also a suffix ([Sedgewick & Wayne, *Algorithms*, §5.3 Substring Search](https://algs4.cs.princeton.edu/53substring/)). On a mismatch after `k` matched characters, shift the pattern by `k - pi[k]` instead of restarting at the next text character. The table is computed by the same fallback rule: extend the current prefix when the next characters agree, otherwise fall back to `pi[k-1]`.

The key invariant is that after a shift, the already-matched suffix of the text is guaranteed to equal the new prefix of the pattern, so no candidate alignment is skipped. Total search time is `O(n + m)`: the text index advances at most `n` times and the fallback moves are bounded by the advances.

## Worked example

Text `T = ABC ABCDAB ABCDABCDABDE`, pattern `P = ABCDABD` (the standard KMP example from Sedgewick and Wayne). The prefix table is:

```
i:    0 1 2 3 4 5 6
P:    A B C D A B D
pi:   0 0 0 0 1 2 0
```

At `T[11]`, six characters `ABCDAB` have matched, but `T[11]` is not `D`. Since `pi[6] = 2`, shift by `6 - 2 = 4`; the known suffix `AB` is now aligned as a prefix, and matching resumes without re-reading those two characters. The example eventually finds the full match with no backward movement in `T` ([Sedgewick & Wayne, *Algorithms*, §5.3](https://algs4.cs.princeton.edu/53substring/)).

For Karp-Rabin with a small alphabet, the same idea can be checked by hand: compute the pattern's hash, roll the text window one character at a time using `skip` then `append`, and compare hashes before doing any character comparison.

## Common pitfalls

- **Karp-Rabin:** treating a hash match as proof. Always verify characters unless a collision probability is explicitly accepted.
- **Karp-Rabin:** recomputing each window from scratch, losing the `O(1)` rolling-update advantage.
- **KMP:** an off-by-one in the prefix table. `pi[0] = 0` for a length-based table; fallback uses the previous matched length, not the current text index.
- **KMP:** restarting the text pointer at `i - k + 1`. KMP's whole point is that `i` never decreases.
- **Both:** using a prime/alphabet base that overflows machine words without modular reduction, or forgetting that KMP is deterministic while Karp-Rabin is expected-time randomised.

## Sources

- [MIT 6.006 L9 — Hashing II, String Matching and Karp-Rabin](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-fall-2011/resources/mit6_006f11_lec09/)
- [Sedgewick & Wayne, *Algorithms*, §5.3 Substring Search (Princeton)](https://algs4.cs.princeton.edu/53substring/)