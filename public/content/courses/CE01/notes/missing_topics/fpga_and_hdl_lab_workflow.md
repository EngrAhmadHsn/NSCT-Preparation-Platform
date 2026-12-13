# FPGA and HDL Lab Workflow

Programmable logic devices let a designer implement a digital circuit after the chip has been manufactured, instead of fabricating a new ASIC for every design change. A **CPLD** (complex programmable logic device) contains a small number of large logic blocks with predictable interconnect, which suits wide combinational functions and simple control. An **FPGA** (field-programmable gate array) contains many small lookup-table-based logic cells, flip-flops, routing, and usually block RAM and DSP blocks, so it can host large sequential systems, processors, and arithmetic pipelines ([MIT 6.111, Introductory Digital Systems Laboratory](https://ocw.mit.edu/courses/6-111-introductory-digital-systems-laboratory-spring-2006/)).

## Mechanics

A hardware description language describes structure and behaviour, not a program that a CPU executes. **Verilog** and **VHDL** are the two standard HDLs; a simulator evaluates their concurrent processes, and a synthesis tool maps the subset of constructs that are synthesisable into the FPGA's primitives.

A lab assignment should follow this flow:

1. **Specification.** State the inputs, outputs, clock and reset behaviour, timing requirement, and test vectors before writing RTL.
2. **RTL design.** Write synthesisable modules. Separate the combinational next-state/output logic from the clocked state register.
3. **Simulation.** Build a testbench that drives clock, reset, and input sequences, then check the outputs. Simulation catches functional errors before any hardware is involved.
4. **Synthesis and implementation.** Synthesise, place and route, then inspect warnings, resource utilisation, and the timing report. A failing setup-time check means the logic between two registers is too deep for the clock period.
5. **Hardware validation.** Program the device and test with switches, LEDs, logic analysers, or a serial terminal.

```verilog
module counter4 (
    input  wire       clk,
    input  wire       rst,
    output reg  [3:0] count
);
    always @(posedge clk) begin
        if (rst)
            count <= 4'b0000;
        else
            count <= count + 4'b0001;
    end
endmodule
```

The synthesiser infers four flip-flops and an incrementer. The non-blocking assignment `<=` is required here because the four flip-flops update simultaneously on the same clock edge.

Timing analysis is the key constraint that software simulation does not enforce. Setup slack must be non-negative: the clock period must exceed the worst register-to-register path plus setup and clock-to-Q delays. When it is not, the designer must pipeline the logic, reduce logic depth, or lower the clock frequency.

## Pitfalls

- **Writing non-synthesisable constructs.** `#delay`, `initial` blocks, and file I/O work in a testbench but not on hardware.
- **Incomplete sensitivity lists or missing resets.** `always @*` should cover every read signal, and sequential logic needs a defined initial state.
- **Mixing blocking and non-blocking assignments.** Use blocking `=` in combinational blocks and non-blocking `<=` in clocked blocks.
- **Inferring latches accidentally.** Assign every output in every branch of combinational logic.
- **Ignoring timing reports.** A design that simulates correctly can still fail on hardware when setup or hold constraints are violated.

## Sources

- MIT OpenCourseWare 6.111, Introductory Digital Systems Laboratory (Spring 2006) — https://ocw.mit.edu/courses/6-111-introductory-digital-systems-laboratory-spring-2006/