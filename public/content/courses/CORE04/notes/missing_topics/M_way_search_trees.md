# M-Way Search Trees

## Core definition and the problem solved

A **multiway tree** is "a tree with any number of children for each node" ([NIST DADS — multiway tree](https://xlinux.nist.gov/dads/HTML/multiwaytree.html)). An **m-way search tree** adds an ordering discipline: each node stores up to `m − 1` keys `k₁ < k₂ < … < kⱼ` and up to `m` child pointers `c₀ … cⱼ`, such that every key in `cᵢ₋₁` is less than `kᵢ` and every key in `cᵢ` is greater than `kᵢ`. A binary search tree is the `m = 2` case.

The problem it solves is the *height* of a search tree. A BST of `n` keys has height `Θ(log₂ n)`, so a billion keys costs about thirty levels — thirty block reads on disk. Increasing the fan-out divides the height by `log₂ m`. NIST states the payoff for the B-tree: "This is a good structure if much of the tree is in slow memory (disk), since the height, and hence the number of accesses, can be kept small, say one or two, by picking a large `m`" ([NIST DADS — B-tree](https://xlinux.nist.gov/dads/HTML/btree.html)). The practical rule is to size one node to one disk block.

## Mechanics

**Node layout.** `keys[0..j−1]` sorted ascending, `child[0..j]` with `j ≤ m − 1`. The keys act as separators: a search compares against them and descends into exactly one child.

**Search.** At each node find the unique `i` with `kᵢ₋₁ < key < kᵢ` (linear scan for small `m`, binary search for large `m`), then recurse into `cᵢ₋₁`. Depth is `O(log_m n)` node visits.

**Insert.** Descend as for search until a leaf and place the key in sorted position. If the node now holds `m` keys it overflows and must **split**: the median key moves *up* into the parent (it is not duplicated) and the remaining keys form two nodes. If the parent overflows, split again, cascading upward; splitting the root creates a new root and is the only operation that increases height.

**The fill invariant (B-tree).** NIST defines a B-tree as "a balanced search tree in which every node has between ⌈m/2⌉ and m children, where m > 1 is a fixed integer. `m` is the order. The root may have as few as 2 children"; it is "also known as balanced multiway tree", with specializations the 2-3 tree (`m = 3`) and the 2-3-4 tree (`m = 4`) ([NIST DADS — B-tree](https://xlinux.nist.gov/dads/HTML/btree.html)). The `⌈m/2⌉` minimum stops the tree degenerating and bounds the height at `log_{⌈m/2⌉}((n+1)/2) + 1`.

**Delete.** Remove the key (from an internal node, replace it by its in-order predecessor or successor, which lives in a leaf), then repair any node below `⌈m/2⌉` children by borrowing a key/child from a sibling or merging with one — merges can cascade and shrink the root.

## Minimal worked example

A 2-3 tree (`m = 3`, so each node holds 1 or 2 keys). Insert `10, 20, 30, 40, 50`:

```
[10]                             insert 10
[10,20]                          insert 20
[10,20,30] -> overflow           median 20 moves up
        [20]
       /    \
    [10]    [30]

insert 40: 40 > 20 -> right leaf [30] -> [30,40]
        [20]
       /    \
    [10]   [30,40]

insert 50: 50 > 20 -> [30,40,50] overflow, median 40 moves up
        [20,40]
       /   |    \
    [10] [30]  [50]
```

## Common pitfalls

- **Confusing order with key count.** An order-`m` node has at most `m` *children*, hence at most `m − 1` keys. "Order 3" is a 2-3 tree, not a 3-key node.
- **Applying `⌈m/2⌉` to the root.** NIST explicitly exempts it: "the root may have as few as 2 children".
- **Duplicating the median on a split.** In a B-tree the median moves up and is *removed* from the two halves; duplicating it is the B+-tree separator convention.
- **Only splitting leaves.** An internal node can overflow too; the cascade must continue to the root.
- **Dropping the fill invariant.** Without the `⌈m/2⌉` minimum the tree can degenerate to a chain.
- **Using large `m` for in-memory data.** High fan-out pays off when a node = one disk block. In RAM a huge node ruins cache locality; a balanced BST is usually better there.

## Sources

- [NIST DADS — B-tree](https://xlinux.nist.gov/dads/HTML/btree.html)
- [NIST DADS — multiway tree](https://xlinux.nist.gov/dads/HTML/multiwaytree.html)
