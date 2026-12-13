# Structural Pipeline Hazards

## Core definition and problem solved

A **structural hazard** arises when "an instruction in the pipeline may need a resource being used by another instruction in the pipeline" ([MIT 6.823 L6](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l06_pipeline/)). It is a pure *resource* conflict, not a dependence between the instructions' operands. The problem it solves is the violation of the second ideal-pipeline condition — "no sharing of resources between any two stages" ([MIT 6.823 L5](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l05_singlecycle/)) — which is what makes the simple `tC > max(stage delays)` model optimistic in a real machine.

## Mechanics

MIT 6.823 splits pipeline interactions into three kinds, which must not be confused:

| Kind | Cause | Remedy |
|---|---|---|
| Structural | two stages need the same hardware resource in the same cycle | duplicate / stagger the resource, or stall |
| Data | a later instruction needs a value a later-completing earlier instruction produces | forwarding, or stall (see `forwarding.md`) |
| Control | an instruction determines the next PC (branches, interrupts) | prediction or delayed branching (see `stalls_and_branch_prediction.md`) |

**Where they arise.**

1. *Memory port.* In a 5-stage IF/ID/EX/MA/WB pipeline the IF stage of instruction `i+1` fetches while the MA stage of instruction `i` (a load or store) accesses data memory. A single unified memory cannot serve both. The MIT design avoids this by construction: "a 5-stage pipelined **Harvard** architecture" with separate instruction and data memories ([MIT 6.823 L6](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l06_pipeline/)). Modern cores achieve the same thing with split L1I/L1D caches.
2. *Register-file ports.* Reading two operands and writing one result in the same cycle needs a 3-port (`2R+1W`) file ([MIT 6.823 L5](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l05_singlecycle/)). A single write port shared by integer and floating-point write-back is a structural hazard. Multiporting is expensive: "register files with a large number of ports are difficult to design" — Intel's Itanium GPR file has 128 registers with 8 read and 4 write ports ([MIT 6.823 L5](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l05_singlecycle/)).3. *Non-pipelined functional units.* A multi-cycle divider occupying EX for 20+ cycles blocks every following instruction's EX slot. This survives a perfect memory system; remedies are a pipelined divider, replicated units, or a scheduling queue in front of the unit.
4. *Shared buses / unified L2.* Even with split L1s, both caches share the L2 and the memory bus, so simultaneous misses contend for bandwidth.

**Resolution strategies, in order of cost.** (a) *Duplicate* the resource (split I/D memory, second write port) — costs area and, for register files, delay. (b) *Stagger* accesses within a cycle (write on the falling edge, read on the rising edge) — free if the phase is short enough. (c) *Stall* the younger instruction and inject a bubble — always correct, costs throughput. (d) *Pre-schedule* in the compiler — legal only when the conflict is statically known.

**Invariant.** Feedback-based hazard control only works "provided the instruction at stage i+1 can complete without any interference from instructions in stages 1 to i (otherwise deadlocks may occur)" ([MIT 6.823 L6](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l06_pipeline/)). A structural stall must therefore never block the *older* instruction that owns the resource.

## Worked example

Unified memory, `I1` is a load. IF of `I2` collides with MA of `I1` in cycle t3:

```
        t0  t1  t2  t3  t4  t5  t6  t7
I1 ld   IF  ID  EX  MA  WB
I2          IF  ID  ID  EX  MA  WB
bubble                 nop
```

Fix A (duplicate): split instruction and data memory — no lost cycles. Fix B (stall): hold `I2` in ID for one cycle and inject a `nop` into EX, costing one cycle per load/store pair.

## Common pitfalls

- Calling WAR or WAW dependences "structural". They are data hazards; a resource conflict is about *hardware*, not *values*.
- Assuming split L1 caches eliminate structural hazards. The backing L2 and memory bus are still shared; bandwidth, not port count, becomes the constraint.
- Ignoring non-pipelined functional units when claiming CPI ≈ 1.
- Adding ports for free. MIT warns multiported register files are slower, so duplicating ports can lengthen `tRF` and raise the clock period.
- Stalling a stage *behind* the resource owner, which can deadlock the pipeline.

## Sources

- [MIT 6.823 Computer System Architecture, Fall 2005 — L6 Pipeline Hazards](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l06_pipeline/)
- [MIT 6.823 Computer System Architecture, Fall 2005 — L5 Simple Instruction Pipelining](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l05_singlecycle/)
