# Pipelining

## Core definition and problem solved

Pipelining overlaps the execution of several instructions so that, at any instant, each pipeline stage is working on a different instruction. It does **not** shorten the latency of one instruction; it raises *throughput* (instructions per second) by letting the clock period shrink to the slowest single phase instead of the sum of all phases ([MIT 6.823 L5](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l05_singlecycle/)). The problem it solves is the waste in a single-cycle machine, where every instruction — even a cheap `add` — pays for the full fetch-to-write-back critical path.

## Mechanics

Divide the instruction into phases and place a pipeline register (an *Instruction Register* per stage, plus operand latches) at each boundary. The canonical 5-stage RISC pipeline is **IF** (instruction fetch) → **ID** (decode and register fetch) → **EX** (ALU / address generation) → **MA** (data memory access) → **WB** (register write-back), with a dedicated `IR` holding the instruction for each stage and `A`/`B` latches holding the register operands ([MIT 6.823 L6](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l06_pipeline/)).

Timing invariants:

- Clock period: `tC > max { tIM, tRF, tALU, tDM, tRW }` — the slowest stage sets the clock, and in practice `tDM` dominates ([MIT 6.823 L5](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l05_singlecycle/)).
- Cycle count for `k` instructions in an `n`-stage pipeline with no stalls: `n + k - 1` (fill + steady state + drain).
- Ideal-pipeline conditions, none of which hold exactly in hardware: (1) all objects traverse the same stages; (2) no resource is shared between any two stages; (3) propagation delay is equal across stages; (4) an object entering the pipeline is not affected by the objects ahead of it ([MIT 6.823 L5](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l05_singlecycle/)). Condition (4) is exactly what hazards violate.

**Stage balancing.** With `tIM = tDM = 10`, `tALU = 5`, `tRF = tRW = 1`, merging the fast write-back into the memory phase gives `tC > max{tIM, tRF, tALU, tDM + tRW}` = 11, i.e. a 4-stage pipeline whose critical path grows ~10% versus a 5-stage one — often a worthwhile trade because one fewer register stage also means one fewer set of pipeline registers ([MIT 6.823 L5](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l05_singlecycle/)).

**Maximum speedup.** Unpipelined `tC` is the *sum* of the phases; pipelined `tC` is their *max*:

| Assumption | Unpipelined `tC` | Pipelined `tC` | Speedup |
|---|---|---|---|
| `tIM=tDM=10, tALU=5, tRF=tRW=1`, 4 stages | 27 | 10 | 2.7 |
| all phases = 5, 4 stages | 25 | 10 | 2.5 |
| all phases = 5, 5 stages | 25 | 5 | 5.0 |

So more, more-balanced stages yield higher speedup, bounded in the limit by `n` (the number of stages) ([MIT 6.823 L5](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l05_singlecycle/)).

## Worked example

Five instructions `I1..I5` in the 5-stage pipeline; each row is one instruction, columns are cycles:

```
        t0  t1  t2  t3  t4  t5  t6  t7
I1      IF  ID  EX  MA  WB
I2          IF  ID  EX  MA  WB
I3              IF  ID  EX  MA  WB
I4                  IF  ID  EX  MA  WB
I5                      IF  ID  EX  MA  WB
```

5 instructions complete in 9 cycles (5 + 5 - 1), versus 25 cycles single-cycle at `tC = 5` — but each individual instruction still spends 5 cycles in flight.

## Common pitfalls

- Claiming pipelining speeds up an *instruction*. Latency is unchanged (5 cycles in, 5 cycles out); only the interval between completions drops to 1 cycle.
- Ignoring the **pipeline-register overhead** (setup + clk-to-q) that is added to every stage. Beyond some depth, extra stages *reduce* performance; this is why real designs stop around 5–20 stages.
- Assuming the pipeline stays full. Condition (4) of the ideal pipeline fails whenever hazards appear, so real cycle counts are `n + k - 1 + stalls`.
- Balancing stages on the average instruction mix. The clock is set by the worst-case *phase*, and the worst-case *instruction* within that phase.
- Forgetting that a shared single memory port for instruction fetch and data access violates condition (2) — the classic structural hazard.

## Sources

- [MIT 6.823 Computer System Architecture, Fall 2005 — L5 Simple Instruction Pipelining / Single-Cycle Processors](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l05_singlecycle/)
- [MIT 6.823 Computer System Architecture, Fall 2005 — L6 Pipeline Hazards](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l06_pipeline/)
- [University of Cambridge, Introduction to Computer Architecture (Part IB CST) — syllabus, "Pipelining [2 lectures]"](https://www.cl.cam.ac.uk/teaching/2627/IntComArch/)
