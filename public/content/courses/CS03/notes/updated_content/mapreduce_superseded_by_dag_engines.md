# MapReduce and Hadoop: superseded default, not a removed feature

## What the handout says, and what has been superseded

The CS621 Week 15 material presents MapReduce as *the* framework for large data ("MapReduce is a software framework which supports parallel and distributed computing on large data sets", "Popularized by open-source Hadoop project", "Processes 200 petabytes of data per day (Updated 2022)"). Nothing in the handout mentions any later engine. Three specific claims are now superseded:

1. **MapReduce as the programming model at Google.** Google's own FlumeJava paper states that "many real-world computations require a pipeline of MapReduces, and programming and managing such pipelines can be difficult"; FlumeJava instead builds an execution-plan dataflow graph, optimises it, and runs the result "on appropriate underlying primitives (e.g., MapReduces)" ([FlumeJava, Google Research](https://research.google/pubs/flumejava-easy-efficient-data-parallel-pipelines/)). MapReduce was demoted from *the* model to one *low-level primitive* behind an optimiser.
2. **Batch-only is sufficient.** The Dataflow model paper argues the field must "stop trying to groom unbounded datasets into finite pools of information" — a direct supersession of MapReduce's assumption that the input is a bounded set whose shuffle can be materialised to disk ([The Dataflow Model, Google Research](https://research.google/pubs/the-dataflow-model-a-practical-approach-to-balancing-correctness-latency-and-cost-in-massive-scale-unbounded-out-of-order-data-processing/)). Apache Beam, founded in 2016 when Google moved the Cloud Dataflow SDKs and runners to the Apache Incubator, is the unified batch **and** streaming model that resulted ([About Apache Beam](https://beam.apache.org/about/)).
3. **Every stage must hit disk.** Spark's RDD is "a fault-tolerant collection of elements that can be operated on in parallel", and users "may also ask Spark to persist an RDD in memory, allowing it to be reused efficiently across parallel operations" ([Spark RDD Programming Guide](https://spark.apache.org/docs/latest/rdd-programming-guide.html)). MapReduce's materialised intermediate shuffle is a cost that modern DAG engines avoid.

**Important qualifier:** this is a *superseded default*, not an end-of-life. Hadoop MapReduce is still shipped and documented today ([Hadoop MapReduce Tutorial](https://hadoop.apache.org/docs/current/hadoop-mapreduce-client/hadoop-mapreduce-client-core/MapReduceTutorial.html)). Do not write "Hadoop is dead"; write "MapReduce is no longer where a new pipeline starts."

## Modern replacement — before / after

Before (one MapReduce job per stage, shuffle materialised to HDFS):

```java
// word count, Hadoop MapReduce style
Job job = Job.getInstance(conf, "wordcount");
job.setMapperClass(WordMapper.class);      // emits (word, 1)
job.setReducerClass(SumReducer.class);     // re-reads shuffle from disk
job.setInputFormatClass(TextInputFormat.class);
job.setOutputKeyClass(Text.class);
job.setOutputValueClass(IntWritable.class);
FileInputFormat.addInputPath(job, new Path(args[0]));
FileOutputFormat.setOutputPath(job, new Path(args[1]));
System.exit(job.waitForCompletion(true) ? 0 : 1);
```

After (a single DAG, results cached in memory, same pipeline shape):

```python
# Spark: chain of transforms on one lineage, no intermediate job
lines  = sc.textFile("hdfs:///input")
counts = (lines.flatMap(lambda l: l.split())
               .map(lambda w: (w, 1))
               .reduceByKey(lambda a, b: a + b)
               .cache())            # persist across actions
counts.saveAsTextFile("hdfs:///output")
```

For a portable pipeline that must run on Spark, Flink or a managed runner, the Beam model expresses the same thing once and lets the runner choose the primitive.

## VU exam vs. modern practice

**VU exam:** MapReduce's map → shuffle → reduce phases, the word-count walkthrough, HDFS/GFS block replication and the Hadoop ecosystem are still valid exam material and still describe a working system. **Modern practice:** start a new pipeline in Spark (RDD/DataFrame) or Beam; treat Hadoop MapReduce as an existing-workload compatibility engine and as the canonical illustration of a data-parallel batch model.

## Sources

- [FlumeJava: Easy, Efficient Data-Parallel Pipelines — Google Research](https://research.google/pubs/flumejava-easy-efficient-data-parallel-pipelines/)
- [The Dataflow Model — Google Research](https://research.google/pubs/the-dataflow-model-a-practical-approach-to-balancing-correctness-latency-and-cost-in-massive-scale-unbounded-out-of-order-data-processing/)
- [MapReduce: Simplified Data Processing on Large Clusters — Google Research](https://research.google/pubs/mapreduce-simplified-data-processing-on-large-clusters/)
- [Apache Beam — About / Why Apache Beam](https://beam.apache.org/about/)
- [Apache Spark — RDD Programming Guide](https://spark.apache.org/docs/latest/rdd-programming-guide.html)
- [Apache Hadoop — MapReduce Tutorial (current docs)](https://hadoop.apache.org/docs/current/hadoop-mapreduce-client/hadoop-mapreduce-client-core/MapReduceTutorial.html)
