# Bucket Sort

## Core definition and the problem solved

Bucket sort is "a distribution sort where input elements are initially distributed to several buckets based on an interpolation of the element's key"; each bucket is then sorted if necessary, and the buckets' contents are concatenated ([NIST DADS — bucket sort](https://xlinux.nist.gov/dads/HTML/bucketsort.html)). It is also known as **bin sort**.

The problem it solves is beating the `Ω(n log n)` comparison barrier — comparison sorts cannot do better because a binary decision tree needs `n!` leaves ([MIT 6.006 S20, Lecture 5](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/resources/mit6_006s20_lec5/)). Bucket sort uses the *value* of the key to compute a bucket index directly. Where radix sort exploits digits of a bounded integer, bucket sort exploits the **distribution** of the keys: if you know roughly how many keys fall in each sub-range, you can size the buckets so each is tiny.

## Mechanics

Let `n` keys lie in `[lo, hi)` and `B` be the number of buckets (commonly `B = n`).

1. **Interpolate.** `k = ⌊B · (key − lo)/(hi − lo)⌋` — an affine map from the key range onto `0 … B−1`, the "interpolation of the element's key" ([NIST DADS — bucket sort](https://xlinux.nist.gov/dads/HTML/bucketsort.html)).
2. **Distribute.** Append each element to the end of bucket `k`, preserving input order inside a bucket.
3. **Sort buckets.** Sort each non-empty bucket with a cheap algorithm — insertion sort, since buckets are expected to hold 1–3 elements.
4. **Concatenate.** Walk buckets `0 … B−1` in index order and emit their contents.

**Cost.** Distribution is `Θ(n)`; concatenation is `Θ(B)`; the real cost is `Σ_i (cost of sorting bucket i)`. If keys are spread roughly uniformly each bucket holds `O(1)` elements in expectation, so the whole algorithm is `Θ(n)` expected — a *distributional* statement, not a worst case. Adversarial or heavily skewed keys pile everything into one bucket, the sort degenerates to insertion sort, and the run is `Θ(n²)`.

**Space.** NIST gives `O(n log log n)` "taking into account a distribution of keys", since "some buckets will have a lot of keys" ([NIST DADS — bucket sort](https://xlinux.nist.gov/dads/HTML/bucketsort.html)). Bucket sort is therefore **not in-place**.

**Relation to the family.** NIST lists histogram sort, counting sort and top-down radix sort as specializations and draws the distinctions precisely: "A bucket sort uses fixed-size buckets (or a list per bucket). A histogram sort sets up buckets of exactly the right size in a first pass. A counting sort uses one bucket per key" ([NIST DADS — bucket sort](https://xlinux.nist.gov/dads/HTML/bucketsort.html)). Counting sort is the `B = u` end-point, the direct-access-array construction MIT uses as the building block for radix sort ([MIT 6.006 S20, Lecture 5](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/resources/mit6_006s20_lec5/)).

**Stability.** Stable if step 2 appends (never prepends) and step 3 uses a stable inner sort.

## Minimal worked example

Keys in `[0, 1)`, `n = 8` buckets, index `k = ⌊8·key⌋`:

```
input : 0.78  0.17  0.39  0.26  0.72  0.94  0.21  0.12
index :   6     1     3     2     5     7     1     0

B0: 0.12
B1: 0.17 0.21
B2: 0.26
B3: 0.39
B4: —
B5: 0.72
B6: 0.78
B7: 0.94

concat: 0.12 0.17 0.21 0.26 0.39 0.72 0.78 0.94
```

Only `B1` held two elements, so the inner sorting work was negligible.

## Common pitfalls

- **Assuming `Θ(n)` is guaranteed.** Expected-time only, under a well-behaved key distribution; worst case is `Θ(n²)`.
- **Skewed keys.** A clustered distribution produces one giant bucket. Re-map with a non-linear interpolation, or size buckets from a histogram.
- **Out-of-range keys.** A key outside `[lo, hi)` yields an index `≥ B` or `< 0` — clamp it, or normalise first.
- **Bucket count ≠ array length.** Too few buckets and each is large; too many and `Θ(B)` allocation and scanning dominate. `B ≈ n` is the usual compromise.
- **Claiming in-place.** It needs `Θ(n + B)` auxiliary storage.
- **Prepending instead of appending.** Prepending reverses equal-key order and silently breaks stability.
- **Confusing it with radix sort.** Radix sort buckets on one *digit* of the key and needs `c` passes; bucket sort buckets on the *whole* key in one pass.

## Sources

- [NIST Dictionary of Algorithms and Data Structures — bucket sort](https://xlinux.nist.gov/dads/HTML/bucketsort.html)
- [MIT 6.006 Introduction to Algorithms, Spring 2020 — Lecture 5: Linear Sorting](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/resources/mit6_006s20_lec5/)
