# Buses, Storage, and HDL Lab Work

## Core definition and problem solved

A *system bus* is "a collection of wires used to transfer data using a pre-determined communication protocol" ([MIT 6.004 L20](https://ocw.mit.edu/courses/6-004-computation-structures-spring-2017/pages/c20/c20s1/)). It exists so independently designed components compose without redesign: "the important part of the system architecture is the interfaces". The parallel backplane bus worked only "as long as the rate of transactions wasn't too fast, say less than 50 MHz"; beyond that, clock skew, driver conflicts and connector reflections made shared multi-drop wires unusable, so the industry moved to **serial, unidirectional, point-to-point links with switches**.

## Mechanics

**Parallel bus transaction.** The *bus master* drives the operation, the slave's address and (for writes) the data; the *slave* watches for its address at each sample edge, performs the operation, signals completion, and may return data. Unanswered transactions time out with an error ([MIT 6.004 L20](https://ocw.mit.edu/courses/6-004-computation-structures-spring-2017/pages/c20/c20s1/)).

**Why it broke.** Too little time for a driver to enable, propagate and settle before the sample edge; the clock reaches cards at different times so two can drive at once; and energy reflects off every impedance discontinuity. A PCB trace is a transmission line — ~50 Ω, ~18 cm/ns — so termination matching `Z0` is required ([MIT 6.004 L20](https://ocw.mit.edu/courses/6-004-computation-structures-spring-2017/pages/c20/c20s1/)).

**The fix.** One driver, one receiver, differential signalling, clock recovery from the data. IBM's **8b/10b** code maps 8 message bits to 10 transmitted bits, guaranteeing a transition at least every 6 bit times. Throughput scales by *lanes*: a PCIe 2.0 lane runs 5 Gb/s LVDS over 100 Ω wires; packets carry a training sequence, start, payload and end, and the transaction layer reassembles messages across lanes — 8 lanes give ~4 GB/s ([MIT 6.004 L20](https://ocw.mit.edu/courses/6-004-computation-structures-spring-2017/pages/c20/c20s1/)).

**Topologies** (1 cost unit per link, 1 time unit per hop): ring `O(n)` links and `O(n)` latency; crossbar `O(N^2)` switches, `O(n)` messages per unit time, latency 1; 2D mesh `O(n)` links and `O(sqrt n)` latency; 3D mesh `O(cube root n)`, the physical lower bound ([MIT 6.004 L20](https://ocw.mit.edu/courses/6-004-computation-structures-spring-2017/pages/c20/c20s1/)).

**Storage.** NVM Express defines how host software talks to non-volatile memory over PCIe, RDMA and TCP; it is the standard for SSDs in U.2, M.2, AIC and EDSFF form factors, and its spec set spans Base, Command Set, Transport, Boot and Management Interface documents ([NVM Express](https://nvmexpress.org/specifications/)). Redundancy follows the RAID model: Storage Spaces is "conceptually similar to redundant array of independent disks (RAID)", offering *simple* (striped), *mirror* (two-way tolerates one failure, three-way two, at 50% and ~66% overhead) and *parity* (better capacity efficiency, lower write performance); a Storage Bus Cache tiers hot data onto NVMe/SSD in front of HDDs ([Microsoft Learn](https://learn.microsoft.com/en-us/windows-server/storage/storage-spaces/overview)).

**Lab work.** Cambridge's *Introduction to Computer Architecture* covers "mapping SystemVerilog descriptions of hardware (including a processor) onto an FPGA board" ([Cambridge IntComArch](https://www.cl.cam.ac.uk/teaching/2627/IntComArch/)); *ECAD and Architecture Practical Classes* add SystemVerilog and RISC-V assembler training, "implementing multiple and divide for a RISC-V processor", optional work "integrating a multiply/divide unit into a processor pipeline", and "learn how to debug hardware and software systems in simulation" ([Cambridge ECAD+Arch](https://www.cl.cam.ac.uk/teaching/2627/ECAD+Arch/)). MIT 6.004 shows the simulator route: pipelining a processor in the load-aware Jade simulator ([MIT 6.004 L15](https://ocw.mit.edu/courses/6-004-computation-structures-spring-2017/pages/c15/)).

## Worked example

A synthesizable synchronous counter — the building block of a lab bus interface:

```systemverilog
always_ff @(posedge clk)          // synthesisable: one clock, non-blocking
  if (rst)        count <= '0;
  else if (wen)  count <= count + 1'b1;
```

## Common pitfalls

- Modelling a board-level wire as an equipotential node at GHz rates; real traces are transmission lines needing termination.
- Assuming a *wider* parallel bus scales. Skew, reflections and driver contention cap it; serial lanes win.
- Saying "NVMe" to mean a connector. It is a protocol; PCIe/RDMA/TCP are transports, U.2/M.2/EDSFF are form factors.
- Comparing redundancy schemes only on capacity; mirroring costs ~50–66% overhead but writes far faster than parity.
- Using `initial`, `#delay` or blocking assignments in SystemVerilog meant for FPGA synthesis — simulation-only constructs.
- Comparing simulators without noting whether delay is load-dependent (Jade is; most RTL simulators are not).

## Sources

- [MIT 6.004 L20 — System-level Communication](https://ocw.mit.edu/courses/6-004-computation-structures-spring-2017/pages/c20/c20s1/)
- [MIT 6.004 L15 — Pipelining the Beta](https://ocw.mit.edu/courses/6-004-computation-structures-spring-2017/pages/c15/)
- [NVM Express — Specifications](https://nvmexpress.org/specifications/)
- [Microsoft Learn — Storage Spaces overview](https://learn.microsoft.com/en-us/windows-server/storage/storage-spaces/overview)
- [Cambridge — Introduction to Computer Architecture](https://www.cl.cam.ac.uk/teaching/2627/IntComArch/)
- [Cambridge — ECAD and Architecture Practical Classes](https://www.cl.cam.ac.uk/teaching/2627/ECAD+Arch/)
