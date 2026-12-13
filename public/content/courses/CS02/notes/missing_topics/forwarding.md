# Forwarding (Bypassing)

## Core definition and problem solved

Forwarding (bypassing) routes a result from a later pipeline register directly back to an earlier stage's input, instead of waiting for register-file write and read-back. MIT states the three resolution options for a data hazard as: freeze earlier stages until the data is available (interlocks), "if data is available somewhere in the datapath provide a bypass to get it to the right stage", or speculate and kill later ([MIT 6.823 L6](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l06_pipeline/)). Without bypassing, a RAW dependence on the immediately preceding ALU instruction costs 3 stall cycles in a 5-stage pipeline; with it, the consumer's EX stage takes the producer's ALU output next cycle at zero stall cost.

## Mechanics

**Where the value lives.** A result is available at three points: the ALU output `Y` (end of EX), the memory read data (end of MA), and the register-file write port (WB). A full bypass network therefore has two paths into the EX stage's operand muxes — `EX/MEM → EX` and `MEM/WB → EX` — plus the register file, which in MIT's model is `2R+1W` ([MIT 6.823 L5](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l05_singlecycle/)). An instruction three stages behind already reads the correct value from the file.

**The control signal.** MIT derives the bypass select from the stall match logic. The naive form is `ASrc = (rsD = wsE) . weE . re1D` — "is the D-stage source register the same as the E-stage destination, is the E-stage instruction writing a register, and does D actually read that operand". That is wrong, because *only ALU and ALUi instructions* have results ready at the end of EX; a load does not. The write-enable splits into two components, `we-bypassE` (ALU, ALUi) and `we-stallE` (LW, JAL, JALR), giving

```
ASrc  = (rsD = wsE) . we-bypassE . re1D
stall = ((rsD = wsE) . we-stallE + (rsD = wsM).weM + (rsD = wsW).weW) . re1D
      + ((rtD = wsE) . weE       + (rtD = wsM).weM + (rtD = wsW).weW) . re2D
```

([MIT 6.823 L6](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l06_pipeline/)). `re1D`/`re2D` are the "does this instruction read rs / rt" enables — needed because not every opcode reads both fields (e.g. `LW` reads only `rs`, `J` reads neither) ([MIT 6.823 L6](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l06_pipeline/)).

**Residual stall — the load-use hazard.** Even on a fully bypassed datapath one interlock survives: `stall = (rsD = wsE) . (opcodeE = LW) . (wsE != 0) . re1D + (rtD = wsE) . (opcodeE = LW) . (wsE != 0) . re2D` ([MIT 6.823 L6](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l06_pipeline/)). The load result exists only after MA, too late for the next instruction's EX, so exactly **one** bubble is unavoidable. The classic software answer was the MIPS-I *load delay slot*: the compiler schedules an independent instruction or inserts a NOP; MIPS-II removed it ([MIT 6.823 L6](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l06_pipeline/)).

**Cost.** "Full bypassing may be too expensive to implement"; typically only frequently used paths are provided, since "some infrequently used bypass paths may increase cycle time and counteract the benefit of reducing CPI" ([MIT 6.823 L6](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l06_pipeline/)).

## Worked example

`r1 <- r0 + 10` followed by `r4 <- r1 + 17`:

```
Without bypass (3 bubbles):        With EX->EX bypass (0 bubbles):
I1  IF ID EX MA WB                 I1  IF ID EX MA WB
I2     IF ID ID ID ID EX MA WB     I2     IF ID EX MA WB
I3            IF IF IF IF ...      I3        IF ID EX MA WB
```

The bypass mux (`ASrc` on operand A, `BSrc` on B) selects `I1`'s ALU output `Y` instead of `rd1` from the register file.

## Common pitfalls

- Omitting `re1`/`re2`: matching `rs` on an instruction that does not read it (a jump) creates false hazards.
- Treating the load-use case as solvable by forwarding. The data arrives a cycle late; one bubble or a compiler-scheduled delay slot is required.
- Assuming forwarding removes *all* stalls. It removes RAW stalls on ALU results; control and structural hazards are untouched.
- Adding every bypass path. Each mux is on the critical path and can raise `tC`, cancelling the CPI gain.
- Confusing forwarding with register renaming: renaming removes WAR/WAW false dependences, forwarding only shortens RAW latency.

## Sources

- [MIT 6.823 L6 — Pipeline Hazards](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l06_pipeline/)
- [MIT 6.823 L5 — Simple Instruction Pipelining](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l05_singlecycle/)
