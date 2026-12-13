# A brief review of Von-Neumann architecture

## Core definition and the problem it solves

Almost all modern computers are built on the **stored-program** architecture developed by John von Neumann in 1945, now called the von Neumann model ([MIT 6.004, §9.1 The von Neumann Model](https://ocw.mit.edu/courses/6-004-computation-structures-spring-2017/pages/c9/c9s1/)). Before it, a general-purpose machine was re-wired or re-plugged for each problem. The stored-program insight is that **main memory holds the CPU's instructions as well as its data** — both are just binary words — so re-programming becomes "change the contents of memory" rather than "change the hardware". That single decision makes compilers, loaders, operating systems and all of modern software possible.

## The three components

1. **CPU**, which itself contains a *datapath* (registers, ALU, and the wires to move values between them) and a *control unit* (a finite-state machine that decodes instructions and emits control signals). The control unit holds the **program counter (PC)** — the address in main memory of the next instruction — plus a small amount of logic translating instruction fields into control signals ([MIT 6.004 §9.1](https://ocw.mit.edu/courses/6-004-computation-structures-spring-2017/pages/c9/c9s1/)). It also takes **status signals** from the datapath, which is how a program can branch on "this value was zero".
2. **Main memory**, a read/write array of W words of N bits. The CPU sends an *address* (an array index) and, after a short delay (tens of nanoseconds today), the memory returns the N-bit value; writes use the same protocol with data flowing the other way.
3. **I/O devices** that talk to the outside world and to *secondary storage*, which — unlike main memory — retains values when power is removed.

## The execution cycle (invariants)

Every instruction executes in the same four steps ([MIT 6.004 §13.1](https://ocw.mit.edu/courses/6-004-computation-structures-spring-2017/pages/c13/c13s1/)):

1. **Fetch** — the PC is routed to main memory as the address; memory returns the encoded instruction.
2. **Decode** — the instruction's fields (an *opcode* plus register/operand fields) become control signals.
3. **Execute** — the specified source registers are read from the register file, the ALU performs the operation, and the result is written to the destination register; `LD`/`ST` instead address **the same main memory** that holds the instructions.
4. **Update PC** — to the address of the next instruction; branches and procedure calls break the default "PC + 1" sequencing.

A concrete instance (the Beta used in MIT 6.004): a 32-bit PC, thirty-two 32-bit registers R0–R31 addressed by 5-bit instruction fields, and 32-bit word memory with byte addressing, so the maximum address space is 2³² bytes = 2³⁰ words ≈ 4 GB.

## Minimal worked example

```asm
; Beta: sum = a + b stored at word 0 and 1
      LD(R31, a, R1)     ; R31 == 0, so R1 <- mem[a]
      LD(R31, b, R2)     ; R2 <- mem[b]
      ADD(R1, R2, R3)    ; R3 <- R1 + R2  (ALU result to register file)
      ST(R3, sum, R31)   ; mem[sum] <- R3
      HALT()
```

Each line is one fetch/decode/execute/update-PC cycle; `LD` and `ST` are the only operations that touch the same memory the instructions came from.

## Common pitfalls

- **Thinking instructions and data are distinguishable.** They are not: "we can't tell by looking at the values — it's how they are used by the CPU that distinguishes instructions from data." Loaded into the *datapath* it is data; loaded by the *control logic* it is an instruction. That ambiguity is exactly why a program can modify itself, and why it can be corrupted by a bad pointer.
- **Forgetting the memory is one shared resource.** The CPU–memory link is the von Neumann bottleneck; every `LD`/`ST` and every fetch compete for it, which is why caches and the memory hierarchy exist — they present "a large, uniform address space" while actually moving data between fast SRAM and slow DRAM behind the scenes ([MIT 6.004 §14.1](https://ocw.mit.edu/courses/6-004-computation-structures-spring-2017/pages/c14/c14s1/)).
- **Assuming word-level addressing everywhere.** The Beta only supports full 32-bit word access; most real ISAs also offer byte and half-word accesses, which changes alignment rules.
- **Treating the ISA as hardware detail.** It is "a contract between the designers of the digital hardware and the programmers", and because old software must keep running, an ISA can live for decades.

## Sources

- [MIT OpenCourseWare 6.004 Computation Structures — 9.1 The von Neumann Model](https://ocw.mit.edu/courses/6-004-computation-structures-spring-2017/pages/c9/c9s1/)
- [MIT OpenCourseWare 6.004 Computation Structures — 13.1 Building the Beta (Instruction Fetch/Decode)](https://ocw.mit.edu/courses/6-004-computation-structures-spring-2017/pages/c13/c13s1/)
- [MIT OpenCourseWare 6.004 Computation Structures — 14.1 Caches and the Memory Hierarchy](https://ocw.mit.edu/courses/6-004-computation-structures-spring-2017/pages/c14/c14s1/)
- [MIT OpenCourseWare 6.004 Computation Structures — course home](https://ocw.mit.edu/courses/6-004-computation-structures-spring-2017/)
