# Association Rule Mining: Apriori and Frequent-Pattern Trees

**Association-rule mining** discovers co-occurrence structure in transaction data. Given items $\mathcal I$ and transactions $T=\{t_1,\dots,t_n\}$, an itemset $X\subseteq\mathcal I$ has support count $\sigma(X)=|\{t_i:X\subseteq t_i\}|$ and support $s(X)=\sigma(X)/n$. A rule $X\Rightarrow Y$, with disjoint itemsets, has support $s(X\cup Y)$ and confidence $c=s(X\cup Y)/s(X)=P(Y|X)$. Lift $c/s(Y)$ compares confidence with $Y$'s baseline prevalence; lift greater than 1 indicates positive association, not causation. IBM's association-rules overview frames the task as finding relationships among item occurrences. [1]

## Apriori

Apriori exploits the **downward-closure (anti-monotone) property**: every nonempty subset of a frequent itemset is frequent, so any itemset with an infrequent subset cannot be frequent. If `min_support` is a count threshold, the algorithm is:

1. Scan transactions to find frequent 1-itemsets $L_1$.
2. Generate candidate $k$-itemsets $C_k$ by joining frequent $(k-1)$-itemsets and pruning candidates with an infrequent $(k-1)$-subset.
3. Scan the database to count candidates; retain $L_k=\{c\in C_k:\sigma(c)\ge min\_sup\}$.
4. Repeat until no candidates remain; generate rules from each frequent itemset and retain those meeting `min_confidence`.

For rule generation, confidence is also anti-monotone with respect to moving items from consequent to antecedent: if $X\Rightarrow Y$ is weak, moving more items into the antecedent cannot increase confidence. This permits pruning. Apriori's worst case is expensive because many candidates and database scans may be required, especially with low support thresholds or dense, long transactions. [2]

## Frequent-Pattern trees (FP-Growth)

**FP-Growth** avoids explicit candidate generation. A first scan obtains item frequencies; infrequent items are discarded and each transaction's remaining items are ordered by a fixed global frequency order. A second scan inserts these ordered transactions into an **FP-tree**: shared prefixes share nodes, node counts record support, and a header table links occurrences of each item. A node-link chain lets the algorithm visit all occurrences of an item. [3]

For each frequent item, FP-Growth constructs a **conditional pattern base** from prefix paths reaching it, builds a conditional FP-tree, and recursively grows suffix patterns. Frequent itemsets are produced by concatenating the suffix with patterns mined from the conditional tree. The FP-tree is a compressed representation, not automatically a list of all frequent itemsets. Compression is greatest when transactions share prefixes; sparse data with little prefix sharing offers less advantage. [3]

## Minimal example

Transactions: `{bread,milk}`, `{bread,butter}`, `{bread,milk,butter}`, `{milk,butter}`. With minimum support count 2, `bread` support is $3/4$, `milk` $3/4$, `butter` support is $3/4$, and `{bread,milk}` $2/4=0.5$. Rule `{bread,milk}\Rightarrow{butter}` has support $2/4$ and confidence $2/2=1.0$. Since butter's baseline support is $3/4$, lift is $1/(0.75)=1.33$. It would be wrong to infer that bread and milk cause butter purchases.

## Common pitfalls

- High confidence can be trivial when the consequent is already very frequent; inspect support and lift.
- Statistical association does not establish causation, temporal order, or practical value.
- Very low thresholds can cause candidate/FP-tree explosion and huge rule sets.
- Rules must be validated for stability; repeated testing on one sample creates spurious discoveries.

## Sources

[1] IBM, *What are association rules?*, https://www.ibm.com/think/topics/association-rules
[2] GeeksforGeeks, *Apriori Algorithm*, https://www.geeksforgeeks.org/machine-learning/apriori-algorithm/ (implementation-oriented supplement; theory above follows the support/anti-monotonicity definitions)
[3] GeeksforGeeks, *Frequent Pattern Growth Algorithm*, https://www.geeksforgeeks.org/machine-learning/frequent-pattern-growth-algorithm/