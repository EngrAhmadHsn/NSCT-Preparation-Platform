# Memory Management and Garbage Collection

## Core definition and the problem solved

CS301 uses pointers throughout but never explains where the memory lives or who gives it back. MIT splits the picture cleanly. The **heap** is "a chunk of memory for the C program to use", which you "can think of … as a giant array", accessed "using special *pointer* syntax"; the **stack** is the other half: "C functions get allocated on the stack" — "pushed on" when called, "popped off" when they return ([MIT 6.088 IAP 2010, Lecture 1](https://ocw.mit.edu/courses/6-088-introduction-to-c-memory-management-and-c-object-oriented-programming-january-iap-2010/resources/mit6_088iap10_lec01/)).

The problem manual management creates is that C and C++ give you the heap *without* an automatic reclaim. MIT states the two goals as designating chunks of memory as currently in use and re-designating a piece as "freed" when the program is done with it, with C supplying `malloc` and `free` from `stdlib.h`. Every block must be released exactly once, on every path. **Garbage collection** is the automatic alternative: MIT classifies memory-managed languages (Java, C#, Scheme/Lisp, ML) as a distinct abstraction layer above C/C++.

## Mechanics

**Process layout.** The MIT process-context diagram orders segments by address: `Text`, `Data`, `Bss`, `Heap`, with the `Stack` at the high end — heap grows upward, stack downward. Consequence: stack frames vanish at return, so a pointer to a local dangles immediately.

**Manual lifetime.** In C++ the rule is explicit: "The objects created by new expressions … persist until the pointer returned by the new expression is used in a matching delete expression. If the original value of pointer is lost, the object becomes unreachable and cannot be deallocated: a memory leak occurs" ([cppreference — new expression](https://en.cppreference.com/cpp/language/new)).

**Garbage collection as graph search.** MIT 6.006 lists "garbage collection" among the applications of graph search ([MIT 6.006 F11, Lecture 13](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-fall-2011/resources/mit6_006f11_lec13/)). Treat every allocated block as a vertex and every pointer stored in a block as a directed edge; the **roots** are the stack frames, globals and registers. A tracing collector searches (BFS/DFS) from the roots and marks everything reachable; anything unmarked is garbage. Two families exist: **reference counting** (free when the count hits zero; simple, but cannot reclaim cycles) and **tracing** (mark-sweep / copying; handles cycles, costs a pause).

**The C++ middle path: RAII.** "Resource Acquisition Is Initialization or RAII, is a C++ programming technique which binds the life cycle of a resource that must be acquired before use … to the lifetime of an object" ([cppreference — RAII](https://en.cppreference.com/cpp/language/raii)). `std::unique_ptr` "owns … and manages another object via a pointer and subsequently disposes of that object when the unique_ptr goes out of scope" ([cppreference — std::unique_ptr](https://en.cppreference.com/cpp/memory/unique_ptr)).

## Minimal worked example

```cpp
Node* make_manual(bool ready) {          // correct on the happy path only
    Node* p = new Node(7);
    if (!ready) return nullptr;           // LEAK: p is lost, no delete runs
    return p;                             // caller must delete exactly once
}

std::unique_ptr<Node> make_raii(bool ready) {   // correct on every path
    auto p = std::make_unique<Node>(7);
    if (!ready) return nullptr;           // p's destructor frees the Node
    return p;
}
```

The leak in `make_manual` is the cppreference case of the pointer going out of scope; a `throw` between `new` and `return` leaks identically.

## Common pitfalls

- **Losing the only pointer.** Overwriting or dropping a heap pointer leaks the block forever.
- **Use-after-free (dangling pointer).** After `free`/`delete` the address may be reused by a later allocation, so the stale pointer aliases unrelated data.
- **Double free.** Releasing the same block twice corrupts the allocator's free list.
- **Returning the address of a local.** The stack frame is "popped off" at return, so the address dangles immediately.
- **`new[]` with plain `delete`.** Array allocation must be matched by `delete[]`.
- **Assuming GC prevents all leaks.** Tracing reclaims only *unreachable* objects; a block still referenced from a long-lived container is reachable but dead — a logical leak.
- **Assuming GC is free.** Tracing costs `Θ(live heap)` per cycle; reference counting adds per-assignment overhead and still misses cycles.

## Sources

- [MIT 6.088 IAP 2010 — Lecture 1: The Abstract Memory Machine](https://ocw.mit.edu/courses/6-088-introduction-to-c-memory-management-and-c-object-oriented-programming-january-iap-2010/resources/mit6_088iap10_lec01/)
- [MIT 6.006 Introduction to Algorithms, Fall 2011 — Lecture 13: Graphs I, Breadth-First Search](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-fall-2011/resources/mit6_006f11_lec13/)
- [cppreference — new expression (Memory leaks)](https://en.cppreference.com/cpp/language/new)
- [cppreference — RAII](https://en.cppreference.com/cpp/language/raii)
- [cppreference — std::unique_ptr](https://en.cppreference.com/cpp/memory/unique_ptr)
