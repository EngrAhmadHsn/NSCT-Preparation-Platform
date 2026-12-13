# Swift: implicitly parallel scripting for distributed file-based work

## Core idea and the problem it solves

Swift (the parallel scripting language of Wilde, Foster and Kesselman, Argonne/University of Chicago — **not** Apple's Swift) is a *data-oriented, coarse-grained* scripting language for workflows whose payload is collections of files rather than in-memory arrays ([Swift User Guide](http://swift-lang.org/guides/release-0.94/userguide/userguide.html)). The problem it solves is the gap between two bad options for large-scale scientific pipelines: a shell script that is serial and tied to one machine, or an explicit MPI/Spark job that forces the programmer to manage ranks, staging, scheduling and failure by hand. Swift lets the author write a short, *sequential-looking* script and have the runtime extract parallelism, schedule execution across clusters, grids and clouds, and move the data ([Swift home](http://swift-lang.org/main/)).

## Mechanics

1. **Data model.** Every variable is strongly typed and *single-assignment* — it is assigned exactly once ([Swift User Guide](http://swift-lang.org/guides/release-0.94/userguide/userguide.html)). Types are atomic (primitive) or *mapped*. A mapped type says the data does not live in CPU-addressable memory but in POSIX-like files; a *mapper* is the language construct that declares the physical layout (directories, file names, remote servers) of a logical dataset. Example: `binaryfile f1<"/home/yongzh/data/file1.bin">;` uses the implicit `single_file_mapper`. Mappers are parameterised on location, so a dataset can be re-pointed at another replica without touching the logic.
2. **Implicit parallelism via dataflow.** A statement executes as soon as *all* of its input parameters have values. Consequently `y = p(x); z = q(x);` may run `p` and `q` concurrently, while `y = p(x); z = q(y);` is serialised by the dependency on `y`. Parallelism is therefore a property of the data-dependence graph, not of explicit fork/join.
3. **Array iteration.** `foreach v, k in a { b[k] = a[k] * 2; }` sweeps a (possibly sparse, possibly million-element) mapped array; the elements are independent, so the loop body becomes a set of concurrent tasks. `@length(array)` blocks until every element has been written.
4. **Execution pipeline.** The script is compiled to an XML intermediate form, then to a **Karajan** workflow, then executed by the Swift runtime ([Swift User Guide](http://swift-lang.org/guides/release-0.94/userguide/userguide.html)). Application procedures run at *sites*. A site = worker nodes + an execution mechanism (GRAM, Falkon, or **coasters**) + a site-shared file system reachable by a transfer mechanism (GridFTP or coasters). The client creates a run directory per site, stages inputs there, submits jobs, and stages outputs back.
5. **Throttling and packing.** Concurrency is bounded by `foreach.max.threads` and `throttle`; the number of LRM (local resource manager) jobs is set by `slots`, the nodes per job by `maxnodes`/`nodegranularity`, and workers per node by `jobspernode`. Optimal runs require these to line up: `jobspernode × slots ≈ foreach.max.threads`.
6. **Fault handling.** Swift restarts failed tasks and can run *replicas* of a job to tolerate slow/straggler nodes; `replication.enabled` turns this on and `replication.limit` caps the copies.

## Minimal example

```swift
type imagefile;

app (imagefile out) blur(imagefile inp, float sigma) {
    convert blur -blur 0x@sigma @inp @out;
}

imagefile src<"frames/*.png">;          // mapped dataset via glob mapper
imagefile dst[];

float s = 2.0;
foreach f, i in src {                   // every element is an independent task
    dst[i] = blur(f, s);                // staged, executed remotely, restaged
}
// dst is complete only when all mapped outputs exist; @length(src) forces that.
```

## Common pitfalls

- Treating `foreach` as a serial loop. The body is unordered and concurrent; writing to a shared accumulator makes the result non-deterministic.
- Assuming mapped data is in memory. A mapped value is a *handle*; touching its bytes means a file access and possibly a GridFTP transfer.
- Letting the throttle/`slots`/`jobspernode` settings disagree, which silently produces waves of tiny LRM jobs and terrible throughput.
- Forgetting that per-site file systems are **not** assumed to be mutually visible, so cross-site data flow implies real transfers.
- Depending on replication for correctness rather than for straggler tolerance: replication costs resources and `replication.limit` may leave a task unscheduled.

## Sources

- [The Swift Parallel Scripting Language — project home](http://swift-lang.org/main/)
- [Swift User Guide (release 0.94)](http://swift-lang.org/guides/release-0.94/userguide/userguide.html)
- [Swift Tutorial](http://swift-lang.org/swift-tutorial/doc/tutorial.html)
