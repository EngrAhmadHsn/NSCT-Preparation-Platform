# Laplace, Z-Transform, and Frequency Response

## Definition and Problem

The Laplace transform generalizes the Fourier transform to signals and systems that are not absolutely integrable, including unstable exponentials and growing modes, by weighting the signal with a convergence factor e^(-sigma t). For discrete-time systems the Z-transform plays the same role, generalizing the discrete-time Fourier transform (DTFT) with a radial convergence factor r^(-n). The problem these transforms solve is analysis of linear systems with arbitrary initial behavior: differential and difference equations become algebraic equations, and a system is summarized by a transfer function whose poles and zeros reveal stability, resonance, and frequency selectivity.

## Mechanics and Equations

The bilateral Laplace transform is X(s) = integral from -infinity to infinity of x(t) e^(-s t) dt, with s = sigma + jw. The set of s for which the integral converges is the region of convergence (ROC). For a causal LTI system with input X(s) and output Y(s), the transfer function is H(s) = Y(s)/X(s), and the output is Y(s) = H(s) X(s). For a rational H(s) = N(s)/D(s), the roots of N(s) are zeros and the roots of D(s) are poles. The system is BIBO stable if and only if the ROC includes the entire jw-axis; for a causal rational system this is equivalent to all poles lying in the open left half-plane. The frequency response is H(jw), obtained by evaluating H(s) on s = jw, provided the jw-axis lies in the ROC. The unilateral Laplace transform handles initial conditions for t >= 0, which is why it dominates circuit and control analysis. In discrete time, the Z-transform is X(z) = sum over n of x[n] z^(-n), with z = r e^(jw). The transfer function is H(z), and stability for a causal system requires all poles strictly inside the unit circle; the discrete-time frequency response is H(e^(jw)) evaluated on |z| = 1. The relationship between the transforms is direct: the Laplace transform of a sampled signal maps to the Z-transform through z = e^(sT), linking the s-plane and z-plane. Stanford's EE261 materials present these transform relationships and ROC conventions in detail [Stanford EE261](https://see.stanford.edu/Course/EE261).

## Worked Example

Consider the causal continuous-time system H(s) = 1/(s^2 + 3s + 2) = 1/[(s+1)(s+2)]. Its poles are s = -1 and s = -2, both in the left half-plane, so the causal system is BIBO stable and the ROC is Re(s) > -1, which includes the jw-axis. The frequency response is H(jw) = 1/[(1 + jw)(2 + jw)]. At w = 0, H(0) = 1/2, so a constant input is scaled by 0.5. At high frequency the magnitude falls as 1/w^2, a two-pole low-pass roll-off of -40 dB per decade. The impulse response follows by partial fractions: h(t) = (e^(-t) - e^(-2t)) u(t), confirming absolute integrability and hence stability. For a discrete counterpart, H(z) = 1/(1 - 0.5 z^(-1)) has a pole at z = 0.5 inside the unit circle, so it is stable, with h[n] = (0.5)^n u[n] and frequency response H(e^(jw)) = 1/(1 - 0.5 e^(-jw)), a smooth low-pass response with no finite zeros.

## Pitfalls

A Laplace transform expression is incomplete without its ROC: the same rational function can correspond to a causal stable system or an anti-causal unstable one depending on the region chosen. Stability must be judged with the ROC, not just pole locations, unless causality is explicitly assumed. Evaluating H(s) at s = jw is invalid if the jw-axis lies outside the ROC, which is exactly the unstable case. In discrete time, poles on the unit circle are not BIBO stable even though they are not outside it; they produce sustained oscillations. Finally, the frequency response describes only the steady-state sinusoidal response, so it says nothing about transient behavior or initial-condition response, which require the full transform solution.

## Sources

- https://see.stanford.edu/Course/EE261
- https://ocw.mit.edu/courses/6-003-signals-and-systems-fall-2011/
- https://ocw.mit.edu/courses/res-6-007-signals-and-systems-spring-2011/