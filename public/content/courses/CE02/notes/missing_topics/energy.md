# Energy and Power in Computer Architecture

## Core definition and problem solved

**Power** is energy per unit time; **energy** is power integrated over time, `E = P x t`. Architecture treats them as first-class constraints alongside performance: MIT frames the architect's concern as both absolute performance and MIPS/$, together with absolute power and MIPS/watt ([MIT 6.823 L1](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l01_earlydev/)). A processor can meet a latency target yet still be unusable if its energy drains a battery or its power density exceeds what cooling can remove. This is the **power wall**: raising clock frequency raises power faster than it raises useful throughput.

## Mechanics

CMOS power has two components ([MIT 6.004, Design Tradeoffs](https://ocw.mit.edu/courses/6-004-computation-structures-spring-2017/pages/c8/c8s1/)):

- **Dynamic power** — spent charging and discharging node capacitance when signals switch. For one full charge/discharge cycle, `P_dynamic = f C V_DD^2`; with `N` nodes switching per cycle, multiply by `N`. Voltage is the strongest lever because it is squared.
- **Static (leakage) power** — consumed even when no node changes. MIT notes that as devices shrank and operating voltages fell, gate-oxide and subthreshold effects made leakage increasingly important ([MIT 6.004](https://ocw.mit.edu/courses/6-004-computation-structures-spring-2017/pages/c8/c8s1/)).

Stanford's on-chip model decomposes total dissipation into interconnect, logic, memory, and clock distribution/latches, with logic and memory further split into dynamic and leakage terms ([MIT 6.004, Design Tradeoffs](https://ocw.mit.edu/courses/6-004-computation-structures-spring-2017/pages/c8/c8s1/)). Consequently, an optimisation that reduces logic switching may still leave clock-tree and memory energy untouched.

Architectural levers follow directly from the equation ([MIT 6.004](https://ocw.mit.edu/courses/6-004-computation-structures-spring-2017/pages/c8/c8s1/)):

1. **Reduce switched capacitance** — operand isolation: latch an ALU module's inputs when its result is not selected, so internal nodes do not toggle.
2. **Reduce frequency** — slow or stop the clock when idle; race to service an event, then return to a low-power state.
3. **Reduce voltage** — voltage/frequency scaling; the quadratic term dominates savings.
4. **Remove supply** — power-gate unused blocks, accepting wake-up latency.

## Worked example

MIT's back-of-envelope estimate assumes a 1 GHz CPU, `10^8` internal nodes that can change each cycle, nodal capacitance `C = 1 fF`, and `V_DD = 1 V`:

```
P = N x f x C x V^2
  = 10^8 x 10^9 x 10^-15 x 1^2
  = 100 W
```

The same source notes that lowering `V_DD` from 3.3 V to 1 V alone gives more than a tenfold power reduction ([MIT 6.004](https://ocw.mit.edu/courses/6-004-computation-structures-spring-2017/pages/c8/c8s1/)). For a battery-powered device, energy matters more: a 2 W processor running for 5 s spends 10 J, while a 5 W processor finishing the same job in 1 s spends 5 J — higher power can mean lower energy.

## Common pitfalls

- Reporting only watts. For battery life and electricity cost, use joules per task, `P x time`; a faster, higher-power design can win on energy.
- Treating frequency as free performance. Dynamic power grows linearly with `f`, and sustaining a higher `f` usually requires higher `V`, compounding the cost.
- Ignoring leakage after clock gating. Stopping transitions removes dynamic power, not static power; power gating is needed for that.
- Comparing MIPS/watt across different ISAs or workloads. Instruction counts and work per instruction differ, just as they do for raw MIPS.

## Sources

- [MIT 6.004 — Design Tradeoffs (power and energy)](https://ocw.mit.edu/courses/6-004-computation-structures-spring-2017/pages/c8/c8s1/)
- [MIT 6.823 L1 — History of Calculation and Computer Architecture](https://ocw.mit.edu/courses/6-823-computer-system-architecture-fall-2005/resources/l01_earlydev/)