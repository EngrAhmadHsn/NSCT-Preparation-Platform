# Spark SQL, Analytics, Machine Learning, and Streaming

**Core definition and problem solved.** Apache Spark is a distributed execution engine for batch, SQL, graph, ML, and streaming workloads over cluster data. Its central abstraction is the RDD lineage DAG; higher-level **DataFrames/Datasets** add a schema and Catalyst optimizer, while Spark SQL exposes SQL and structured ETL. This unifies workloads that otherwise require separate MapReduce, Hive, Mahout, and Storm-like systems ([Spark Overview](https://spark.apache.org/docs/latest/)). **Spark MLlib** supplies distributed, DataFrame-based algorithms; **Structured Streaming** treats a live stream as an unbounded table ([SQL Guide](https://spark.apache.org/docs/latest/sql-programming-guide.html); [ML Guide](https://spark.apache.org/docs/latest/ml-guide.html); [Streaming Guide](https://spark.apache.org/docs/latest/streaming-programming-guide.html)).

**Mechanics.** A Spark application has a driver and executors; the driver builds a logical plan, Catalyst optimizes and produces physical operators, and the DAG scheduler splits work into stages at shuffle boundaries and tasks per partition ([Job Scheduling](https://spark.apache.org/docs/latest/job-scheduling.html)). DataFrames are RDDs of `Row` with a schema; `spark.sql("...")` and the DataFrame API share the optimizer. **Analytics on Hadoop/Spark** means reading HDFS/Hive/Parquet, filtering/aggregating/joining in parallel, and writing results back; columnar formats such as Parquet enable predicate pushdown and column pruning ([SQL Data Sources](https://spark.apache.org/docs/latest/sql-data-sources.html)).

**ML on Spark.** MLlib's Pipeline API chains `Transformer` and `Estimator` stages; `fit()` learns parameters (e.g., logistic regression weights, a scaler's mean/variance) and `transform()` applies them. Data is featurized into vectors and split into train/test sets. Algorithms include classification/regression, clustering (k-means), collaborative filtering (ALS), and feature transformers. Evaluation uses metrics such as accuracy, precision/recall, RMSE, and silhouette. This is data-parallel training on partitions; correctness requires the same preprocessing in training and serving ([ML Classification/Regression](https://spark.apache.org/docs/latest/ml-classification-regression.html)).

**Streaming.** Structured Streaming models input as an append-only table; a query runs incrementally, with output modes **append**, **complete**, and **update**. Triggers control micro-batch timing; checkpoints store offsets and state for exactly-once fault recovery (with replayable sources and idempotent sinks). **Event-time windows** plus watermarks bound late-data handling: state older than `maxEventTime − watermarkDelay` can be dropped. DStreams are the older micro-batch API where each batch is an RDD ([Streaming Guide](https://spark.apache.org/docs/latest/streaming-programming-guide.html)).

**Worked example (Scala/Spark SQL + streaming).**

```scala
val df = spark.read.parquet("hdfs:///events/")
df.createOrReplaceTempView("events")
spark.sql("SELECT user, COUNT(*) c FROM events WHERE ts >= '2027-01-01' GROUP BY user").show()

val stream = spark.readStream.format("kafka")
  .option("subscribe", "clicks").load()
val counts = stream.withWatermark("ts", "10 minutes")
  .groupBy(window($"ts", "5 minutes")).count()
counts.writeStream.outputMode("update").format("console").start()
```

**Common pitfalls.** `collect()`/large broadcast joins can OOM the driver or executors; relying on processing time instead of watermarked event time gives wrong windows under late data; a checkpoint path reused by a different query corrupts state; fitting preprocessing on the full dataset leaks test information; treating `cache()` as free ignores memory and GC cost; and `outputMode("complete")` on high-cardinality aggregations rewrites unbounded state.

## Sources
- [Apache Spark — Documentation](https://spark.apache.org/docs/latest/)
- [Apache Spark — SQL, DataFrames and Datasets](https://spark.apache.org/docs/latest/sql-programming-guide.html)
- [Apache Spark — SQL Data Sources](https://spark.apache.org/docs/latest/sql-data-sources.html)
- [Apache Spark — MLlib: Classification and Regression](https://spark.apache.org/docs/latest/ml-classification-regression.html)
- [Apache Spark — Structured Streaming](https://spark.apache.org/docs/latest/streaming-programming-guide.html)
- [Apache Spark — Job Scheduling](https://spark.apache.org/docs/latest/job-scheduling.html)
- [IBM — Machine Learning](https://www.ibm.com/think/topics/machine-learning)