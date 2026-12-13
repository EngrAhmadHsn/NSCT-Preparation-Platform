# NoSQL Systems

## Core definition and the problem solved

A NoSQL (non-relational) database is "an approach to database design that enables the storage and querying of data outside the traditional structures found in relational databases" — instead of fixed tables of rows and columns, the record lives inside a single self-contained data structure such as a JSON document, and the design does not require a schema ([IBM](https://www.ibm.com/think/topics/nosql-databases)).

The problem it solves is the scaling wall of the relational model. CS403 normalises a domain into many relations and joins them back at query time, with integrity constraints enforced by the engine. That works well on one machine, but growth then means *vertical* scaling (bigger hardware), which is expensive and finite. NoSQL removes the join dependency — "non-relational, which eliminates the need for connecting tables" — and adds built-in sharding and replication so the workload can be divided across two or more servers, i.e. *horizontal* scaling ([IBM](https://www.ibm.com/think/topics/nosql-databases)).

## Mechanics

**1. Data models.** NoSQL is a family, not one model. IBM lists five primary models ([IBM](https://www.ibm.com/think/topics/nosql-databases)):

| Model | Record shape | Typical use | Examples |
|---|---|---|---|
| Key-value | dictionary of key → opaque value | caching, session/cart state | Redis, Memcached |
| Document | self-describing JSON/BSON/XML document | content management, user profiles | MongoDB |
| Wide-column | rows keyed by column family; only touched columns read | big data, multi-datacentre analytics | Apache Cassandra, HBase |
| Graph | nodes + edges + properties | knowledge graphs, relationship traversal | Neo4J |
| In-memory | data resident in RAM, not disk | low-latency access | IBM solidDB |

**2. Distribution.** Nodes are replicated, and data is sharded by a key so no single server owns the whole set.

**3. Consistency trade-off (CAP).** Brewer's CAP theorem states a distributed system can reliably deliver only two of consistency, availability and partition tolerance ([MongoDB](https://www.mongodb.com/resources/basics/databases/cap-theorem)). Because partitions are unavoidable in real networks, the practical choice is CP versus AP: a **CP** system "maintains consistency across replicas by delaying responses until updates are confirmed and acknowledged"; an **AP** system keeps serving and "may return slightly inconsistent data" ([MongoDB](https://www.mongodb.com/resources/basics/databases/cap-theorem)). The result is a consistency *model* per system — strong consistency (every replica returns the same data immediately after a write) versus eventual consistency (replicas differ temporarily until they synchronise) ([MongoDB](https://www.mongodb.com/resources/basics/databases/cap-theorem)). Note the 2012 clarification: "pick two" is an oversimplification, because consistency and availability "shift depending on network conditions" ([MongoDB](https://www.mongodb.com/resources/basics/databases/cap-theorem)).

## Minimal worked example

The same fact as a MongoDB document instead of a join across normalised relations:

```javascript
// document = self-describing unit; no separate ORDER / CUSTOMER tables
db.orders.insertOne({
  orderId: 1007,
  customer: { id: "C42", name: "A. Khan" },
  items: [ { sku: "B9", qty: 2 }, { sku: "C1", qty: 1 } ],
  placedAt: ISODate("2026-03-01T10:15:00Z")
});

db.orders.find({ "customer.id": "C42" });   // read back by embedded field
```

A document is a set of field/value pairs and the enclosing BSON document is the unit of data exchange and storage ([MongoDB](https://www.mongodb.com/docs/manual/core/document/)); CRUD operations are `insert*`, `find`, `update*`, `delete*` ([MongoDB](https://www.mongodb.com/docs/manual/crud/)). The equivalent SQL would require `orders ⋈ customers ⋈ order_items`.

## Common pitfalls

- **No joins means duplicated data.** Denormalised, embedded data must be updated in many places; IBM warns that mismatched document schemas "can be problematic for complex transactions, leading to data corruption" ([IBM](https://www.ibm.com/think/topics/nosql-databases)).
- **Schema-less ≠ no schema.** The constraint moves from the engine to application code; nothing stops `name` and `first_name` drifting across documents ([IBM](https://www.ibm.com/think/topics/nosql-databases)).
- **Eventual consistency surprises.** An AP read right after a write may return a stale value; read-your-writes must be designed for explicitly.
- **Key-value stores cannot scan.** IBM notes a key-value model is "not ideal when you need to pull multiple records at a time" ([IBM](https://www.ibm.com/think/topics/nosql-databases)).
- **Wrong tool for integrity-critical data.** Entity integrity, referential integrity and functional dependencies taught in CS403 are not enforced by a document store; choose an RDBMS when correctness beats scale.

## Sources

- [IBM — What is a NoSQL database?](https://www.ibm.com/think/topics/nosql-databases)
- [MongoDB — The CAP Theorem Explained: Consistency, Availability, and Partition Tolerance](https://www.mongodb.com/resources/basics/databases/cap-theorem)
- [MongoDB Manual — Documents](https://www.mongodb.com/docs/manual/core/document/)
- [MongoDB Manual — CRUD Operations](https://www.mongodb.com/docs/manual/crud/)
