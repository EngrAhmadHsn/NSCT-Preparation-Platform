# Condor / HTCondor: high-throughput scheduling over harvested desktop cycles

## Core idea and the problem it solves

Condor (renamed **HTCondor**, from the Center for High Throughput Computing, University of Wisconsin–Madison) is a *high-throughput computing* system, not a tightly coupled parallel system ([HTCondor Manual](https://htcondor.readthedocs.io/en/latest/overview/index.html)). The problem it solves is throughput of **many independent, long-running, individually small jobs** — parameter sweeps, Monte Carlo, image processing — where the constraint is *aggregate jobs completed per day*, not the wall-clock time of one job. Instead of asking for exclusive nodes on a supercomputer, HTCondor *scavenges cycles*: it runs work on idle desktops, lab machines and servers, and yields instantly when the owner touches the keyboard. It also runs on dedicated clusters, and via **glidein** can pull in cloud, HPC-allocation or remote grid resources.

## Mechanics

1. **Pool and daemons.** A pool is a set of machines under one administrative authority. Every machine advertises a **machine ClassAd** describing its resources (Memory, Cpus, GPUs, Disk, OpSys, KeyboardIdle, LoadAvg); every submitted job carries a **job ClassAd** describing its needs and rank.
2. **Matchmaking.** ClassAds are a symmetric, bilateral matching language: the job's `Requirements` and the machine's `START` expression are each evaluated *in the context of the other ad*, so a machine can veto a job and a job can veto a machine ([ClassAd mechanism](https://htcondor.readthedocs.io/en/latest/classads/classad-mechanism.html)). Operators are **total** — every operator has defined behaviour on any operand — which is what makes matching over incomplete, dynamically changing ads well defined. The classic cycle-scavenging policy is `START = Trusted && (ResearchGroup || LoadAvg <= 0.3 && KeyboardIdle > 15*60)`. User rank/requirements are merged with owner policy into a single adjudication of resource requests against resource offers.
3. **Ownership and reliability.** Once submitted, the job "is like money in the bank": HTCondor owns it and will run it to completion even if the submit or execute machine crashes, restarting it elsewhere ([Exceptional Features](https://htcondor.readthedocs.io/en/latest/overview/exceptional-features.html)). This is the core of *cycle scavenging*: preempted jobs migrate (checkpoint/restart for the standard universe; simple requeue for vanilla).
4. **Heterogeneity.** A single pool may mix OSes and node shapes; HTCondor detects memory, cores and GPUs per machine and only matches jobs whose requirements fit.
5. **No reimplementation.** Unmodified C/Fortran/Python/R/Matlab executables are run; parallelisation comes from submission, not from rewriting.
6. **Ordering.** DAGMan expresses a workflow as a directed acyclic graph; the output of one node is the input of another, and HTCondor runs them in dependency order ([DAGMan introduction](https://htcondor.readthedocs.io/en/latest/automated-workflows/dagman-introduction.html)).
7. **Scale and security.** Pools scale horizontally to hundreds of thousands of execute cores; strong authentication and on-the-wire encryption are on by default, and execution-point scratch directories can be encrypted so a stolen node leaks nothing.
8. **Federation.** *Flocking* lets a job from one pool run on another; *glidein* advertises remote (cloud / HPC / grid) machines into the local pool.

## Minimal example

```bash
# submit file: parameter sweep, no source change
executable   = simulate.exe
arguments    = $(SEED)
queue 1000 SEED from ( $(shell seq 1 1000) )
requirements = (OpSys == "LINUX") && (Memory > 2048)
request_memory = 2048
request_cpus   = 1
transfer_files = ALWAYS
output       = out.$(SEED).log

$ condor_submit sweep.sub     # -> schedd takes ownership
$ condor_q                    # job ClassAds in the queue
$ condor_status -const 'KeyboardIdle > 3600 && Memory > 4000'
```

## Common pitfalls

- **Assuming MPI-style guarantees.** HTCondor jobs are independent; a single job gets no speedup, and losing an execute node mid-run means a restart unless the job was built for checkpointing.
- **Forgetting `request_memory`/`request_cpus`.** Without them the matchmaker may place a 8 GB job on a 2 GB desktop and the node's OOM killer does the killing.
- **Ignoring the owner.** The machine's `START`/`PREEMPT` policy wins; a job that never matches is usually failing a machine-side constraint, not a job-side one.
- **Using strict `==` where `=?=` is meant.** `==` yields UNDEFINED when an attribute is missing and can silently break matching; `=?=` gives a defined two-valued result.
- **Confusing throughput with latency.** Queuing delay dominates for a single job; HTCondor wins only when there are many.

## Sources

- [HTCondor — project home](https://htcondor.org/)
- [HTCondor Manual — Overview](https://htcondor.readthedocs.io/en/latest/overview/index.html)
- [HTCondor Manual — Exceptional Features](https://htcondor.readthedocs.io/en/latest/overview/exceptional-features.html)
- [HTCondor Manual — ClassAd Mechanism](https://htcondor.readthedocs.io/en/latest/classads/classad-mechanism.html)
- [HTCondor Manual — DAGMan Introduction](https://htcondor.readthedocs.io/en/latest/automated-workflows/dagman-introduction.html)
- [HTCondor Manual — condor_submit man page](https://htcondor.readthedocs.io/en/latest/man-pages/condor_submit.html)
