# Deque (Double-Ended Queue)

## Core definition and the problem solved

A deque is "a data structure in which items may be added to or deleted from the head or the tail", also known as a doubly-ended queue — short for Double-Ended QUEue, pronounced "deck" ([NIST DADS — deque](https://xlinux.nist.gov/dads/HTML/deque.html)).

The problem it solves is that the two linear structures CS301 already teaches are each half of the answer. A **stack** restricts all activity to one end; a **queue** fixes one end for insertion and the other for removal. Neither expresses "add at the front *or* the back, remove from the front *or* the back". A deque generalises both: any deque is trivially a stack (`push_front`/`pop_front`) or a queue (`push_back`/`pop_front`). Uses that need the general form include work-stealing schedulers, sliding-window maximum, undo/redo histories and two-ended level-order traversals.

## Mechanics

**ADT.** `insertFront(x)`, `insertBack(x)`, `deleteFront()`, `deleteBack()`, `getFront()`, `getBack()`, `isEmpty()` — all `O(1)`.

**Representation 1 — circular array.** Keep a fixed-capacity array `a[0..cap-1]`, an index `head` at the current front, and a count `sz`:

- `insertBack`: write at `a[(head + sz) mod cap]`, `sz++`.
- `insertFront`: `head = (head − 1 + cap) mod cap`, write at `a[head]`, `sz++`.
- `deleteFront`: read `a[head]`, `head = (head + 1) mod cap`, `sz--`.
- `deleteBack`: read `a[(head + sz − 1) mod cap]`, `sz--`.

**Invariant.** The `sz` elements occupy ring positions `head, head+1, …, head+sz−1` (mod `cap`), front to back. When `sz == cap` the ring is full; double the capacity and copy the ring out starting at index 0 — an `O(n)` operation that happens only after `cap/2` insertions, so `O(1)` amortised.

**Representation 2 — doubly linked list.** `O(1)` at both ends with no resizing and no wrap arithmetic, but `O(n)` indexed access and one allocation per element.

**Representation 3 — segmented array (what the standard library does).** `std::deque` is "an indexed sequence container that allows fast insertion and deletion at both its beginning and its end", and "the elements of a deque are not stored contiguously: typical implementations use a sequence of individually allocated fixed-size arrays, with additional bookkeeping, which means indexed access to deque must perform two pointer dereferences, compared to vector's indexed access which performs only one" ([cppreference — std::deque](https://en.cppreference.com/cpp/container/deque)).

| Operation | Circular array | Doubly linked list | `std::deque` |
|---|---|---|---|
| insert/delete at either end | `O(1)` amortised | `O(1)` | `O(1)` |
| indexed access `a[i]` | `O(1)` | `O(n)` | `O(1)` |
| insert in the middle | `O(n)` | `O(n)` (given node) | `O(n)` |
| contiguous storage | yes (ring) | no | no |

## Minimal worked example

Ring of `cap = 4`, `head = 0`, `sz = 0`:

```
push_back(10)   -> a[(0+0)%4]=a[0]=10        head=0 sz=1
push_front(20)  -> head=(0-1+4)%4=3, a[3]=20  head=3 sz=2
push_back(30)   -> a[(3+2)%4]=a[1]=30         head=3 sz=3
front() = a[3] = 20      back() = a[(3+3-1)%4] = a[1] = 30
pop_front()     -> returns 20, head=(3+1)%4=0, sz=2
front() = a[0] = 10      back() = a[(0+2-1)%4] = a[1] = 30
```

## Common pitfalls

- **Negative modulo.** `(head − 1) % cap` is negative or zero in C++; always add `cap` before the modulus.
- **Forgetting to unwrap on growth.** Copying `a` verbatim leaves the ring rotated; the copy loop must start at `head`.
- **Assuming contiguity.** `std::deque` is *not* contiguous, so you cannot pass `&d[0]` to a C API expecting `int*` — use `std::vector` when contiguity matters.
- **Assuming reference safety everywhere.** End insertions preserve references, but middle insertions invalidate all iterators and are `O(n)` anyway.
- **Choosing a linked list "because deques are linked lists".** The segmented array gives `O(1)` indexing too.
- **Using a deque when a vector suffices.** `std::deque` costs a second dereference per index; if you never touch the front, `std::vector` is faster and contiguous.

## Sources

- [NIST Dictionary of Algorithms and Data Structures — deque](https://xlinux.nist.gov/dads/HTML/deque.html)
- [cppreference — std::deque](https://en.cppreference.com/cpp/container/deque)
