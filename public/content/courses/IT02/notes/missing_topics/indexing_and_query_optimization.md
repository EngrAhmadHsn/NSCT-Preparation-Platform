# Indexing and Query Optimization

A database index is an auxiliary structure that lets the DBMS find rows matching a predicate without scanning the whole table. **Query optimization** is the process that chooses an execution plan — access path, join order and join algorithm — that minimizes estimated cost. The two are tightly coupled: indexes change the plans the optimizer can choose, and the optimizer decides whether an index is worth using at all ([PostgreSQL docs, Using EXPLAIN](https://www.postgresql.org/docs/current/using-explain.html); [Microsoft, Query Processing Architecture Guide](https://learn.microsoft.com/en-us/sql/relational-databases/query-processing-architecture-guide)).

## Mechanics

**Index types.** A **B-tree** index keeps keys sorted and supports equality, range, prefix and ordering queries in O(log n) page accesses. A **hash** index supports equality only. **Bitmap** indexes suit low-cardinality columns in analytical workloads. A **clustered** or index-organized table stores rows in key order, so range scans read consecutive pages; **secondary** indexes store the key plus a row pointer and may require an extra lookup per row.

**Composite indexes** follow the leftmost-prefix rule: an index on `(a, b, c)` can serve predicates on `a`, on `a, b`, and on `a, b, c`, but not on `b` alone. Column order should match the equality columns first, then the range or sort column.

**Cost-based optimization.** The optimizer enumerates candidate plans and estimates their cost from table statistics: row counts, distinct-value counts, histograms, and correlation. It then picks the cheapest plan. Stale statistics cause bad plans, so statistics maintenance (`ANALYZE`) is an administrative task, not a one-time setup step.

**Reading a plan.** `EXPLAIN` shows the operator tree and estimated rows/cost; `EXPLAIN ANALYZE` executes the query and reports actual rows, loops and time. The important checks are:

- estimated versus actual row counts at each node (a large error means stale statistics);
- scan type: sequential scan on a huge table for a selective predicate is a warning sign;
- join algorithm: nested loop is good for small outer inputs with an indexed inner side; hash join suits large unsorted inputs; merge join suits sorted inputs;
- rows removed by a filter after an expensive operation.

```sql
EXPLAIN ANALYZE
SELECT c.customer_id, o.order_date
FROM customers c
JOIN orders o ON o.customer_id = c.customer_id
WHERE c.country = 'PK'
  AND o.order_date >= DATE '2026-01-01';
```

## Pitfalls

- **Indexing every column.** Each index slows inserts and updates and consumes storage; unused indexes also confuse the optimizer.
- **Functions on indexed columns.** `WHERE lower(email) = ...` will not use a plain index on `email`; use an expression index or a functional constraint.
- **Implicit casts.** Comparing a text column to a numeric literal can prevent index use.
- **Over-indexing joins.** An index on the join column of the inner table matters far more than one on the outer table.
- **Optimizing without measuring.** Tuning should be driven by `EXPLAIN ANALYZE` on production-like data volumes, not by intuition on a small test set.

## Sources

- PostgreSQL documentation, Using EXPLAIN — https://www.postgresql.org/docs/current/using-explain.html
- Microsoft, Query Processing Architecture Guide — https://learn.microsoft.com/en-us/sql/relational-databases/query-processing-architecture-guide