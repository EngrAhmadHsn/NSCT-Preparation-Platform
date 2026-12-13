# Topological Order

## Core definition and the problem solved

A **topological order** is "a numbering of the vertices of a directed acyclic graph such that every edge from a vertex numbered `i` to a vertex numbered `j` satisfies `i < j`" ([NIST DADS — topological order](https://xlinux.nist.gov/dads/HTML/topologicalOrder.html)). **Topological sort** is the process of producing such an arrangement: "to arrange items when some pairs of items have no comparison, that is, according to a partial order" ([NIST DADS — topological sort](https://xlinux.nist.gov/dads/HTML/topologicalSort.html)).

The problem it solves is *dependency ordering*. Course prerequisites, Makefile targets and package dependencies are relations where `u` must come before `v` but many pairs are unrelated — a partial order. A comparison sort cannot be used because there is no comparator; topological sort turns the dependency relation into a linear schedule. CS301 covers directed graphs and DFS but never states this ordering rule.

## Mechanics

A **Directed Acyclic Graph (DAG)** is a directed graph containing no directed cycle. MIT defines a topological order of `G = (V, E)` as an ordering `f` on the vertices such that every edge `(u, v) ∈ E` satisfies `f(u) < f(v)`, and states that "a directed graph admits a topological ordering if and only if it is a DAG" ([MIT 6.006 S20, Lecture 10](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/resources/mit6_006s20_lec10/)).

**Full-DFS.** Run DFS repeatedly: "choose an arbitrary unvisited vertex `s`, use A to explore all vertices reachable from `s`", until every vertex is visited. This "visits every vertex once", so "both Full-BFS and Full-DFS run in `O(|V| + |E|)` time" ([MIT 6.006 S20, Lecture 10](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/resources/mit6_006s20_lec10/)).

**The ordering rule.** A *finishing order* is the order in which a Full-DFS finishes visiting each vertex. If `G` is a DAG, **the reverse of a finishing order is a topological order**. MIT's proof: if `u` is visited before `v`, `v` finishes first; if `v` is visited before `u`, `u` cannot be reached from `v` (acyclic), so again `v` finishes first ([MIT 6.006 S20, Lecture 10](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/resources/mit6_006s20_lec10/)).

**Cycle detection comes free.** If the reverse finishing order is *not* a topological order, `G` contains a cycle. To return an actual cycle, keep the ancestors along the current DFS path: "if `G` contains a cycle, Full-DFS will traverse an edge from `v` to an ancestor of `v`" ([MIT 6.006 S20, Lecture 10](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/resources/mit6_006s20_lec10/)).

**Total cost and downstream use.** "Initialization takes `O(|V|)` time, and Topological Sort takes `O(|V| + |E|)` time". Once a DAG is topologically ordered, shortest paths can be computed in one pass by relaxing each vertex's out-edges in that order — DAG Relaxation — which is what makes `O(|V| + |E|)` weighted shortest paths possible on a DAG ([MIT 6.006 S20, Lecture 11](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/resources/mit6_006s20_lec11/)).

## Minimal worked example

DAG with `V = {A, B, C, D, E}` and edges `A→C, B→C, C→D, D→E`.

```
Full-DFS, always taking the alphabetically first unvisited vertex:

visit A -> visit C -> visit D -> visit E ; E has no out-edges
finish E (1)  finish D (2)  finish C (3)  finish A (4)
next unvisited vertex: B -> C already finished ; finish B (5)

finishing order : E, D, C, A, B
reverse         : B, A, C, D, E      <- topological order

check every edge: A(2)<C(3) ok   B(1)<C(3) ok   C(3)<D(4) ok   D(4)<E(5) ok
```

## Common pitfalls

- **Emitting at discovery time instead of finish time.** Pushing a vertex when it is first marked produces a *pre-order*, which is not a topological order.
- **Forgetting the reverse.** The finishing order runs dependencies backwards; the topological order is its reverse.
- **Running a single DFS from one source.** Unreachable vertices are never ordered — that is why Full-DFS exists.
- **Using it on a cyclic graph.** No valid numbering exists; detect the cycle (back edge to an ancestor) and report it rather than return garbage.
- **Assuming uniqueness.** A DAG usually has many valid topological orders; only a total order makes it unique.
- **Treating undirected edges as dependencies.** Topological order is defined only for directed graphs.

## Sources

- [NIST DADS — topological order](https://xlinux.nist.gov/dads/HTML/topologicalOrder.html)
- [NIST DADS — topological sort](https://xlinux.nist.gov/dads/HTML/topologicalSort.html)
- [MIT 6.006 Introduction to Algorithms, Spring 2020 — Lecture 10: Depth-First Search](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/resources/mit6_006s20_lec10/)
- [MIT 6.006 Introduction to Algorithms, Spring 2020 — Lecture 11: Weighted Shortest Paths](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/resources/mit6_006s20_lec11/)
