# Big Data Systems and the Hadoop Platform

**Core definition.** Big data analytics is the use of distributed storage and parallel computation to extract value from datasets whose **volume, velocity, and variety** exceed what a single machine can store or process economically; veracity and value are usually added as the quality and business dimensions. The problem solved is scale: vertical scaling (bigger servers) hits cost and hardware ceilings, so systems scale horizontally across commodity nodes, accepting failures as normal and moving computation to the data. IBM's overview frames this as storing, managing, and analyzing large, diverse datasets with distributed platforms rather than monolithic databases ([IBM](https://www.ibm.com/think/topics/big-data-analytics)).

**Mechanics.** A big-data platform has four layers: distributed storage, resource management, a processing engine, and analytics/ML libraries. Apache Hadoop is the reference open-source platform: **HDFS** for storage, **YARN** for cluster resource management, **MapReduce** for batch processing, and **Hadoop Common** utilities; related projects such as Hive, HBase, and Spark run on the same storage/resource substrate ([Apache Hadoop](https://hadoop.apache.org/docs/stable/)). Hadoop's daemons are the NameNode (namespace metadata), DataNodes (block storage), ResourceManager (per-cluster arbitration), and NodeManagers (per-node containers) ([Cluster Setup](https://hadoop.apache.org/docs/stable/hadoop-project-dist/hadoop-common/ClusterSetup.html)).

HDFS splits files into fixed-size blocks (default 128 MB in current distributions), distributes them across DataNodes, and replicates each block (default factor 3) for fault tolerance; the NameNode keeps the file-to-block map in memory, while clients read/write directly from DataNodes. The design invariant is **write-once, read-many** streaming access optimized for high throughput, not low-latency random updates ([HDFS Design](https://hadoop.apache.org/docs/stable/hadoop-project-dist/hadoop-hdfs/HdfsDesign.html)).

Platforms are commonly compared by processing model: Hadoop MapReduce (disk-based batch), Apache Spark (in-memory DAG execution), stream processors, NoSQL stores, and managed cloud services. The selection invariant is the same: throughput and fault tolerance come from partitioning data and scheduling work near the replicas.

**Worked example (capacity arithmetic).** Storing 1 TB with 128 MB blocks gives `1,048,576 MB / 128 MB = 8,192` logical blocks. With replication factor 3, the cluster stores `8,192 × 3 = 24,576` block replicas, i.e. about 3 TB raw disk before overhead. Adding 1 TB with the same defaults needs 8,192 new blocks and 24,576 replicas; increasing `dfs.replication` to 4 raises raw usage to roughly 4 TB.

```bash
hdfs dfs -mkdir /data
hdfs dfs -put logs.txt /data/        # split into 128 MB blocks, 3x replicated
hdfs dfs -ls /data
hdfs dfsadmin -report   # live DataNodes and capacity
```

**Common pitfalls.** Treating HDFS as a POSIX filesystem (no in-place edits, poor small-file performance because each file/block consumes NameNode metadata); assuming Hadoop removes failures (it masks node loss via replication but NameNode metadata is critical); confusing HDFS block size with the old 64 MB default; and ignoring data locality, so jobs stream terabytes over the network instead of scheduling tasks on nodes holding the blocks.

## Sources
- [IBM — Big Data Analytics](https://www.ibm.com/think/topics/big-data-analytics)
- [Apache Hadoop — stable documentation](https://hadoop.apache.org/docs/stable/)
- [Apache Hadoop — Cluster Setup](https://hadoop.apache.org/docs/stable/hadoop-project-dist/hadoop-common/ClusterSetup.html)
- [Apache Hadoop — HDFS Architecture/Design](https://hadoop.apache.org/docs/stable/hadoop-project-dist/hadoop-hdfs/HdfsDesign.html)