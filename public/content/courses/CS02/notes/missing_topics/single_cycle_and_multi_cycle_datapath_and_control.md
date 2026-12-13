# Single-Cycle and Multi-Cycle Datapath and Control

## Core definition and problem solved

A *datapath* is the collection of hardware state and combinational elements (ALU, register file, muxes, memories) that transforms architectural state; *control* is the logic that drives the datapath's select/write-enable lines so that a given instruction's semantics are realised. The classic design space separates ISA from implementation (microarchitecture): microcoded machines have CPI > 1 with a short cycle, single-cycle unpipelined machines have CPI = 1 with a long cycle, and pipelined machines have CPI = 1 with a short cycle ([MIT 6.823 L5](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l05_singlecycle/)). Both implement the same 5-step sequence — fetch, decode/register fetch, ALU, optional memory, write-back — plus next-PC computation.

## Mechanics

**Single-cycle datapath.** Every instruction executes in one clock period, so the period must cover the *worst-case* instruction (a load touches both memories). The clock inequality is

`tC > tIFetch + tRFetch + tALU + tDMem + tRWB`

and at the rising edge of the next clock the PC, register file and memory are all updated simultaneously ([MIT 6.823 L5](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l05_singlecycle/)). Control is *hardwired*: combinational logic decodes the opcode (and the ALU comparator's `zero?` flag) into `RegDst`, `ExtSel`, `OpSel`, `BSrc`, `MemWrite`, `WBSrc`, `RegWrite`, `PCSrc`. The datapath is Harvard — separate instruction and data memories — so fetch and load/store never contend. Invariant: no state element may be updated mid-cycle; all write-enables are gated by the single clock edge.

**Multi-cycle datapath.** The same datapath is reused across several shorter cycles, with intermediate results held in registers (IR, A/B operand latches, ALUOut, MDR). The period shrinks to the slowest single phase:

`tC > max { tIM, tRF, tALU, tDM, tRW }` (typically `tDM`)

but CPI rises above 1 unless the instruction stream is pipelined ([MIT 6.823 L5](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l05_singlecycle/)). Reusing one ALU and one memory port creates *structural hazards* in a pipeline. Control is no longer a pure function of the opcode: a microsequencer holds a fixed microprogram in a control ROM, emits one microinstruction per step (17 control signals for the MIPS R-type register-transfer step), and computes the next micro-PC from opcode, status bits and a jump type ([MIT 6.823 L4](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l04_microprog/)). Cost: control store size `2^(w+s) x (c+s)` with `w` = opcode+status bits, `c` = control signals, `s` = state bits. For MIPS (`w = 6+2`, `c = 17`, 4 steps per op-group x 8 op-groups + 10 common-sequence states = 42 states, so `s = 6`) the ROM is `2^14 x 23` bits ≈ 48 KB ([MIT 6.823 L4](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l04_microprog/)). Reduction levers: shrink ROM height (encode status bits, group opcodes onto common sequences, condense exceptions to one bit) and shrink width (restrict the next-state encoding, or use *vertical* microcode).

## Worked example

Verilog skeleton showing the single-cycle invariant — every state update is edge-triggered, and mux selects come from combinational decode:

```verilog
// single-cycle MIPS-like step, all state updates on one edge
always @(posedge clk) begin
  if (RegWrite) GPR[rd] <= WBSrc ? MemRData : ALUOut;  // step 5: write-back
  if (MemWrite) DMem[ALUOut] <= RF[rs2];               // step 4: store
  PC <= PCSrc ? ALUOut : PC + 4;                       // next-PC computation
end
// control is combinational, so it cannot hold state
assign {RegDst,ExtSel,OpSel,BSrc,MemWrite,WBSrc,RegWrite,PCSrc}
     = f(inst[31:26], inst[5:0], zero);
```

A multi-cycle version splits this into `fetch`, `decode`, `execute`, `mem`, `wb` states, registering `IR` and `ALUOut` between them.

## Common pitfalls

- Forgetting that single-cycle timing is set by the **slowest instruction**, not the average; a fast R-type add still consumes the load's full period.
- Asserting multi-cycle is "faster" than single-cycle. It has a shorter cycle but higher CPI; compare throughput with `time = IC x CPI x tC`.
- Letting control depend on registered state in a single-cycle design — hardwired control must be purely combinational, otherwise the design is really multi-cycle.
- Ignoring the control-store size explosion; each extra status input bit doubles the ROM, which is why encoding and opcode grouping matter.
- Overlooking that the multi-cycle datapath shares one ALU and one memory port; that sharing is the conflict a pipeline must resolve.

## Sources

- [MIT 6.823 L5 — Single-Cycle Processors](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l05_singlecycle/)
- [MIT 6.823 L4 — Microprogramming](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l04_microprog/)
