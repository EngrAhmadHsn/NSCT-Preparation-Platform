# Scala and RDD Fundamentals

**Core definition.** Scala is a statically typed JVM language that fuses object-oriented and functional programming; it is Apache Spark's implementation language and a common API for Spark jobs. Its concise syntax adds type inference, immutable collections, pattern matching, higher-order functions, traits, and implicits to Java interoperability ([Scala Book](https://docs.scala-lang.org/overviews/scala-book/introduction.html); [Tour of Scala](https://docs.scala-lang.org/tour/tour-of-scala.html)). An **RDD (Resilient Distributed Dataset)** is Spark's immutable, partitioned collection of records that can be rebuilt after node failure using lineage, and operated on in parallel ([RDD Programming Guide](https://spark.apache.org/docs/latest/rdd-programming-guide.html)).

**Mechanics: Scala essentials.** `val` binds an immutable value, `var` a mutable one; a method's last expression is its return value. Collections distinguish immutable (`List`, `Vector`, `Map`) from mutable forms. Functions are first-class: `(x: Int) => x * 2` is a lambda, and `map/filter/reduce/fold` transform collections without loops. Pattern matching decomposes values, including case classes: `x match { case Some(v) => v; case None => 0 }`. Traits provide stackable behavior; `Option[T]` (`Some`/`None`) replaces null. For comprehensions desugar to `map`, `flatMap`, and `withFilter`. Advanced features relevant to Spark include generics with variance annotations, type bounds, implicit parameters/conversions, and lazy evaluation.

**Mechanics: RDD model.** An RDD is defined by five properties: a list of partitions, a function computing each partition, dependencies on parent RDDs, an optional partitioner, and optional preferred locations. **Transformations** (`map`, `filter`, `flatMap`, `reduceByKey`) are lazy and build a lineage DAG; **actions** (`count`, `collect`, `take`, `saveAsTextFile`) trigger a job. Narrow dependencies (`map`, `filter`) pipeline within a stage; wide dependencies (`groupByKey`, `reduceByKey`, joins) require a shuffle and create stage boundaries. `cache()`/`persist()` materializes partitions to avoid recomputation; lineage recomputes lost partitions. `reduceByKey` must be associative/commutative and map-side-combines, so it moves less data than `groupByKey`. Spark parallelizes a local collection with `parallelize(seq, slices)` or reads external data; the closure sent to executors must be serializable. Broadcast variables ship read-only data once per executor; accumulators aggregate write-only metrics ([RDD Programming Guide](https://spark.apache.org/docs/latest/rdd-programming-guide.html)).

**Worked example.** Scala word count in Spark:

```scala
val lines = sc.textFile("hdfs:///logs/app.log", minPartitions = 8)
val counts = lines
  .flatMap(_.split("\\s+"))
  .filter(_.nonEmpty)
  .map(w => (w.toLowerCase, 1))
  .reduceByKey(_ + _)        // map-side combine, then shuffle sums
counts.saveAsTextFile("hdfs:///out/counts")
```

`reduceByKey(_ + _)` is associative and commutative; replacing it with `groupByKey().mapValues(_.sum)` gives the same result but ships every `(word,1)` record across the network.

**Common pitfalls.** Mutating captured `var` state inside tasks only changes executor-local copies; use accumulators. Calling `collect()` on a large RDD overwhelms the driver—use `take` or `saveAsTextFile`. Forgetting `cache()` recomputes long lineage on each action. Using `groupByKey` for sums causes avoidable shuffle. Assuming Scala `Array` is an immutable collection, or that `null` is safe instead of `Option`, produces brittle Spark code. Python/Scala closure references to non-serializable objects (open sockets, unserializable classes) fail at task submission.

## Sources
- [Scala Documentation — Scala Book Introduction](https://docs.scala-lang.org/overviews/scala-book/introduction.html)
- [Scala Documentation — Tour of Scala](https://docs.scala-lang.org/tour/tour-of-scala.html)
- [Apache Spark — RDD Programming Guide](https://spark.apache.org/docs/latest/rdd-programming-guide.html)