# Adjacency Matrix and Adjacency List Implementations

## Core definition and the problem solved

NIST defines the two standard layouts. The **adjacency-matrix representation** is "a representation of a directed graph with `n` vertices using an `n × n` matrix, where the entry at `(i,j)` is 1 if there is an edge from vertex `i` to vertex `j`; otherwise the entry is 0"; a weighted graph stores the weight as the entry ([NIST DADS — adjacency-matrix representation](https://xlinux.nist.gov/dads/HTML/adjacencyMatrixRep.html)). The **adjacency-list representation** is "a representation of a directed graph with `n` vertices using an array of `n` lists of vertices. List `i` contains vertex `j` if there is an edge from vertex `i` to vertex `j`"; an undirected graph puts `j` in `i`'s list *and* `i` in `j`'s list ([NIST DADS — adjacency-list representation](https://xlinux.nist.gov/dads/HTML/adjacencyListRep.html)).

The problem they solve is the trade-off between **space** and **operation cost**: a matrix answers "is `(u,v)` an edge?" in `O(1)` but spends `Θ(n²)` space regardless of how few edges exist; a list spends space proportional to the edges but answers the same question in `O(deg(u))`.

## Mechanics

**Space.** MIT 6.006 stores `Adj` as "a direct access array or hash table", and each `Adj(u)` as "an array or linked list … since usually only iteration is needed"; since `Σ_u deg(u) = 2|E|`, a graph is storable in `Θ(|V| + |E|)` space ([MIT 6.006 S20, Lecture 9](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/resources/mit6_006s20_lec9/)). MIT's Fall 2011 notes label the same diagram "Adjacency List Representation: Space `Θ(V + E)`" ([MIT 6.006 F11, Lecture 13](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-fall-2011/resources/mit6_006f11_lec13/)). The matrix is `Θ(|V|²)` always.

**Which to choose.** NIST defines a **dense graph** as one "in which the number of edges is close to the possible number of edges" and a **sparse graph** as one "in which the number of edges is much less than the possible number" ([NIST DADS — dense graph](https://xlinux.nist.gov/dads/HTML/densegraph.html), [NIST DADS — sparse graph](https://xlinux.nist.gov/dads/HTML/sparsegraph.html)): dense → matrix, sparse → list.

| | Adjacency matrix | Adjacency list |
|---|---|---|
| Space | `Θ(|V|²)` | `Θ(|V| + |E|)` |
| `hasEdge(u,v)` | `O(1)` | `O(deg(u))` |
| Iterate `Adj(u)` | `Θ(|V|)` | `Θ(deg(u))` |
| Full BFS/DFS | `Θ(|V|²)` | `Θ(|V| + |E|)` |
| Parallel edges | cannot represent | can represent |

**Traversal cost.** MIT defines linear time for graphs as `Θ(|V| + |E|)` ([MIT 6.006 S20, Lecture 9](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/resources/mit6_006s20_lec9/)). With lists, BFS/DFS touches every vertex and every edge once. With a matrix, scanning a row costs `Θ(|V|)` even for a vertex with no out-edges, so a full traversal costs `Θ(|V|²)`.

## Minimal worked example

NIST's four-vertex directed example, in both layouts:

```
adjacency matrix            adjacency lists
    1 2 3 4                 1 -> 1 -> 2 -> 3 -> 4
1 [ 1 1 1 1 ]               2 -> 1
2 [ 1 0 0 0 ]               3 -> 2 -> 4
3 [ 0 1 0 1 ]               4 -> 2 -> 3
4 [ 0 1 1 0 ]
```

Note `M[1][1] = 1`: a self-loop, preserved in list form as `1 -> 1`.

## Common pitfalls

- **Matrix on a sparse graph.** `|V| = 10⁵` with `|E| = 3·10⁵` needs `10¹⁰` matrix cells versus about `10⁵` list entries.
- **Zero as the "no edge" sentinel.** In a weighted graph a legitimate weight of `0` is indistinguishable from "no edge"; use an explicit `INF` or a parallel boolean matrix.
- **Undirected graphs store each edge twice.** That is what makes `Σ deg(u) = 2|E|` hold.
- **Ignoring self-loops and parallel edges.** A matrix cannot encode parallel edges at all — check the problem statement before choosing.
- **Non-integer vertex labels.** A direct-access array for `Adj` needs labels `{0, …, |V|−1}`; otherwise use a hash table ([MIT 6.006 S20, Lecture 9](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/resources/mit6_006s20_lec9/)).
- **Mixing the two in one algorithm.** A traversal written against `Adj(u)` silently costs `Θ(|V|)` per vertex if the underlying store is a matrix.

## Sources

- [NIST DADS — adjacency-matrix representation](https://xlinux.nist.gov/dads/HTML/adjacencyMatrixRep.html)
- [NIST DADS — adjacency-list representation](https://xlinux.nist.gov/dads/HTML/adjacencyListRep.html)
- [NIST DADS — dense graph](https://xlinux.nist.gov/dads/HTML/densegraph.html)
- [NIST DADS — sparse graph](https://xlinux.nist.gov/dads/HTML/sparsegraph.html)
- [MIT 6.006 Introduction to Algorithms, Spring 2020 — Lecture 9: Breadth-First Search](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/resources/mit6_006s20_lec9/)
- [MIT 6.006 Introduction to Algorithms, Fall 2011 — Lecture 13: Graphs](https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-fall-2011/resources/mit6_006f11_lec13/)
