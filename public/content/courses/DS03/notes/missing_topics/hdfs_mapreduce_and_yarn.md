# HDFS, MapReduce, YARN, and the Hadoop Ecosystem

**Core definition and problem solved.** HDFS, MapReduce, and YARN form Hadoop's storage, batch-compute, and resource-management core. HDFS solves reliable storage of huge files on failure-prone nodes; MapReduce solves embarrassingly parallel batch computation by restricting programs to `map` and `reduce` transformations; YARN solves multi-tenant cluster scheduling so many applications share nodes without static slot partitioning ([HDFS Design](https://hadoop.apache.org/docs/stable/hadoop-project-dist/hadoop-hdfs/HdfsDesign.html); [YARN](https://hadoop.apache.org/docs/stable/hadoop-yarn/hadoop-yarn-site/YARN.html)).

**Mechanics.**

*HDFS.* Files are split into blocks (default 128 MB), replicated (default 3), and tracked by a NameNode holding the namespace and block map; DataNodes store blocks and report heartbeats/block reports. Writes form a pipeline: the client asks the NameNode for DataNode targets, streams packets through the replica chain, and acknowledges only after all replicas persist. Reads select the nearest replica. Replication placement puts one replica on the local/rack node and others on a different rack, trading write bandwidth for rack-fault tolerance. HDFS favors **throughput over latency** and **write-once/read-many** semantics ([HDFS Design](https://hadoop.apache.org/docs/stable/hadoop-project-dist/hadoop-hdfs/HdfsDesign.html)).

*MapReduce.* Input splits map one-to-one to map tasks, which emit `(key, value)` pairs. The framework sorts and shuffles all values by key to reducers; each reducer runs after its input partition is available. A job's phases are input → map → partition/sort/shuffle → reduce → output; the invariant is that all values for a key reach exactly one reducer. Combiner functions may pre-aggregate map output, valid only for associative/commutative reductions such as sums ([MapReduce Tutorial](https://hadoop.apache.org/docs/stable/hadoop-mapreduce-client/hadoop-mapreduce-client-core/MapReduceTutorial.html)).

*YARN.* The per-cluster **ResourceManager** schedules resources; per-node **NodeManagers** launch and monitor containers; each application has an **ApplicationMaster** that negotiates containers and handles task failure. Scheduling is queue-based; Capacity and Fair schedulers enforce sharing, and dominant-resource fairness generalizes max-min fairness when jobs demand different CPU/memory mixes. Data locality is expressed as node-local, rack-local, or off-rack placement preferences, not a correctness guarantee.

**Worked example.** The canonical word count maps each line to `(word, 1)` and reduces by summing values; `"a b a"` yields map pairs `(a,1),(b,1),(a,1)`, shuffle groups `a→[1,1]`, and output is `(a,2),(b,1)`.

```text
map(line):    for w in split(line): emit(w, 1)
reduce(w, vs): emit(w, sum(vs))
```

With a combiner, the mapper node emits `(a,2)` locally, cutting shuffle records by half in this example.

**Ecosystem components.** **Hive** provides SQL-like queries compiled to distributed execution; **HBase** is a column-oriented, randomly accessible store on HDFS; **ZooKeeper** supplies distributed coordination; **Sqoop** imports/exports relational data; **Flume** ingests streaming logs; **Pig** offers a data-flow scripting layer; **Oozie** schedules workflows ([Hive](https://hive.apache.org/); [HBase](https://hbase.apache.org/); [ZooKeeper](https://zookeeper.apache.org/); [Sqoop](https://sqoop.apache.org/); [Flume](https://flume.apache.org/); [Pig](https://pig.apache.org/)).

**Common pitfalls.** Small HDFS files exhaust NameNode memory; speculative execution duplicates tasks and hurts non-idempotent outputs; a combiner is wrong for operations like mean unless count and sum are carried together; reducer count that is too low creates stragglers and skew; a misconfigured Fair Scheduler `FairCallQueue` may not prevent one queue from monopolizing capacity under heavy load.

## Sources
- [Apache HDFS — Design](https://hadoop.apache.org/docs/stable/hadoop-project-dist/hadoop-hdfs/HdfsDesign.html)
- [Apache MapReduce — Tutorial](https://hadoop.apache.org/docs/stable/hadoop-mapreduce-client/hadoop-mapreduce-client-core/MapReduceTutorial.html)
- [Apache YARN](https://hadoop.apache.org/docs/stable/hadoop-yarn/hadoop-yarn-site/YARN.html)
- [Apache Hive](https://hive.apache.org/), [HBase](https://hbase.apache.org/), [ZooKeeper](https://zookeeper.apache.org/), [Sqoop](https://sqoop.apache.org/), [Flume](https://flume.apache.org/), [Pig](https://pig.apache.org/)