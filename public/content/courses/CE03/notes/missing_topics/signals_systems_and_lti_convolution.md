# Signals, Systems, and LTI Convolution

## Definition and Problem

A signal is a function that carries information about a physical quantity, written as a continuous-time signal x(t) or a discrete-time signal x[n]. Signals are classified as continuous or discrete in time, analog or digital in amplitude, periodic or aperiodic, even or odd, deterministic or random, and energy-type or power-type. Basic operations include time shifting x(t - t0), time scaling x(at), time reversal x(-t), and amplitude scaling. A system maps an input signal to an output signal, y(t) = T{x(t)}. The central problem of signals and systems is to predict the output of a system for an arbitrary input, using only a compact characterization of that system rather than re-solving the underlying physics each time.

## Mechanics and Equations

Four properties dominate system analysis. A system is linear if superposition holds: T{a x1 + b x2} = a T{x1} + b T{x2}; it is time-invariant if a shift in the input shifts the output by the same amount, so x(t - t0) produces y(t - t0). It is causal if the output at time t depends only on inputs at times up to t, and it is bounded-input bounded-output (BIBO) stable if every bounded input produces a bounded output. For a linear time-invariant (LTI) system, the impulse response h(t) = T{delta(t)} is a complete characterization, because any input can be decomposed into weighted, shifted impulses. The output is the convolution integral:

  y(t) = integral from -infinity to infinity of x(tau) h(t - tau) d tau.

In discrete time the same reasoning gives the convolution sum:

  y[n] = sum over k of x[k] h[n - k].

For BIBO stability the impulse response must be absolutely integrable (continuous time) or absolutely summable (discrete time). Causality is equivalent to h(t) = 0 for t < 0, or h[n] = 0 for n < 0. Convolution is commutative, associative, and distributive, so series and parallel connections of LTI blocks reduce to a single equivalent impulse response. These ideas are the standard foundation of MIT's signals and systems treatment [MIT OCW 6.003](https://ocw.mit.edu/courses/6-003-signals-and-systems-fall-2011/).

## Worked Example

Let x(t) = u(t), the unit step, and let an LTI system have h(t) = e^(-t) u(t). Then y(t) = integral of e^(-tau) u(tau) u(t - tau) d tau. For t >= 0 the integrand is nonzero only for 0 <= tau <= t, giving y(t) = integral from 0 to t of e^(-tau) d tau = 1 - e^(-t). For t < 0, y(t) = 0. The step response therefore rises from 0 toward 1 with time constant 1 second. As a discrete check, take x[n] = delta[n] + delta[n-1] and h[n] = (0.5)^n u[n]. The convolution sum gives y[0] = 1, y[1] = 0.5 + 1 = 1.5, y[2] = 0.25 + 0.5 = 0.75, and in general y[n] = (0.5)^n + (0.5)^(n-1) for n >= 1, which decays geometrically and confirms stability.

## Pitfalls

The most common error is reversing or shifting the wrong factor inside the integral: h(t - tau) must be reflected and slid across x(tau), not h(tau) across x(t). Students also forget that convolution of two finite-length discrete sequences of lengths N and M has length N + M - 1. Linearity and time-invariance must be tested separately; a system can be linear but time-varying, or time-invariant but nonlinear. Finally, a bounded impulse response does not imply stability; absolute summability or integrability is the actual condition, and confusing a stable system with a merely causal one leads to wrong conclusions about resonance and blow-up.

## Sources

- https://ocw.mit.edu/courses/6-003-signals-and-systems-fall-2011/
- https://ocw.mit.edu/courses/res-6-007-signals-and-systems-spring-2011/
- https://dspguide.com/