# Stalls and Branch Prediction

## Core definition and problem solved

A **stall** freezes the earlier pipeline stages and injects a `nop` (*bubble*); a **kill** discards an instruction already fetched. "Each stall or kill introduces a bubble in the pipeline", so CPI rises above 1 ([MIT 6.823 L6](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l06_pipeline/)). Branch prediction attacks the control hazard: when direction and target are known only late, fetch must guess. "Branch penalties limit performance of deeply pipelined processors" — modern cores may have "more than 10 pipeline stages between next PC calculation and branch resolution", and branches are 16% of the SPECint92 dynamic mix and 8% of SPECfp92 ([MIT 6.823 L13](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l13_brnchpred/)).

## Mechanics

**Interlock control.** The stall signal is combinational logic fed back to the PC enable and pipeline-register write enables; the downstream stage receives a forced `nop` (`stall.nop + !stall.IRD`). Timing matters: `BEQZ/BNEZ` direction is known only after register fetch, `J`/`JR` targets after instruction fetch, and `JR` is always taken ([MIT 6.823 L13](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l13_brnchpred/)). A jump "kills (not stalls) the following instruction" via a mux before the IR. Feedback is safe only if "the instruction at stage i+1 can complete without any interference from instructions in stages 1 to i (otherwise deadlocks may occur)" ([MIT 6.823 L6](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l06_pipeline/)).

**Software-visible alternatives.** Delay slots replace bubbles with useful work but need compiler cooperation; the MIPS-I *load delay slot* was a software-visible hazard removed in MIPS-II, and such machines may execute many compiler-inserted NOPs. Loop unrolling lengthens the run between branches ([MIT 6.823 L13](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l13_brnchpred/)).

**Static prediction.** Taken probability is ~60–70% overall, but ~90% for backward branches and ~50% for forward ones. ISAs may attach preferred-direction semantics (MC88110: `bne0` preferred taken, `beq0` not taken) or let software choose (HP PA-RISC, Intel IA-64) ([MIT 6.823 L13](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l13_brnchpred/)).

**Dynamic prediction** exploits *temporal* correlation (how this branch resolved last time) and *spatial* correlation (branches resolving together along a preferred path) ([MIT 6.823 L13](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l13_brnchpred/)). The base element is a **2-bit** saturating counter that flips only after two consecutive mistakes; a 4K-entry branch history table (BHT) at 2 bits/entry is ~80–90% accurate. Two-level predictors index one of several BHT sets by global history: the Pentium Pro used the last two outcomes to pick one of four sets (~95% correct), and Yeh & Patt use one history bit `H` to choose between `BHT0`/`BHT1`. A **branch target buffer** (BTB) is a 2^k-entry direct-mapped or associative table of {PC, valid, target} holding only taken branches and jumps, so the next PC is fixed *before* fetch and decode; `PC+4` is fetched on a miss. BTB entries are "considerably more expensive" but redirect fetch earlier and accelerate indirect jumps, while the BHT "can hold many more entries and is more accurate"; both update only after the branch resolves in the E stage. A **return stack** accelerates `JR` returns and is "typically much more accurate than BTBs" ([MIT 6.823 L13](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l13_brnchpred/)).

**Mispredict recovery.** In-order machines kill the instructions after the branch; out-of-order machines keep shadow registers and memory buffers per speculated branch. Modern predictors exceed 95% accuracy ([MIT 6.823 L13](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l13_brnchpred/)).

## Worked example

2-bit counter — state = (predict taken / not taken) x (last prediction right / wrong); only two consecutive mispredictions flip the prediction:

```
strongly T -> weakly T -> weakly NT -> strongly NT
     ^ wrong                                   wrong v
```

MIT's stall diagram holds `I2` in ID for three cycles while EX/MA/WB fill with `nop`, retiring at t7 instead of t4.

## Common pitfalls

- Using a 1-bit predictor on loops: the back-edge mispredicted once at exit flips the bit and mispredicts again on re-entry; 2-bit hysteresis exists for exactly this.
- Expecting a BHT alone to hide the penalty. It "cannot redirect the fetch stream until after the branch instruction is fetched and decoded" — a BTB is needed for early redirect ([MIT 6.823 L13](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l13_brnchpred/)).
- Indexing a direct-mapped BTB by `PC` without a tag check: collisions between nearby branches cause false predictions.
- Predicting returns with a BTB instead of a return stack.
- Confusing a stall with a flush: a stall *holds* state, a kill *discards* it; both inject a bubble but the pipeline-register contents differ.

## Sources

- [MIT 6.823 L13 — Branch Prediction and Speculative Execution](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l13_brnchpred/)
- [MIT 6.823 L6 — Pipeline Hazards](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l06_pipeline/)
