# Sampling and Discrete-Time Systems

**Sampling** converts a continuous-time signal `x(t)` into a sequence `x[n] = x(nT_s)`, where `T_s` is the sampling period and `f_s = 1/T_s` the sampling frequency. The problem is representing a band-limited signal by discrete values without losing information. **Aliasing** occurs when distinct continuous frequencies become indistinguishable after sampling, so the central question is how fast to sample and how to reconstruct [1].

## Sampling theorem and aliasing

Multiplying by an impulse train samples the signal; in frequency this repeats the spectrum at multiples of `f_s`. If `x(t)` contains no frequency above `B` Hz, its spectrum copies do not overlap provided `f_s > 2B`. The **Nyquist rate** is `2B`; the **Nyquist frequency** of a sampled system is `f_s/2`. A component at `f_0 > f_s/2` appears at the alias `|f_0 - k f_s|` folded into `[-f_s/2, f_s/2]`. For example, a 9 kHz tone sampled at 10 kHz aliases to 1 kHz, and no later processing can distinguish it from a genuine 1 kHz tone. Real systems therefore place an analogue **anti-alias low-pass filter** before the ADC, not after it [1][2].

Ideal reconstruction uses a low-pass filter with cutoff between `B` and `f_s/2` and sinc interpolation:

`x(t) = sum_n x[n] sinc((t - nT_s)/T_s)`.

Practical DACs use zero-order holds plus reconstruction filters, so images of the baseband spectrum must also be suppressed. Sampling exactly at `2B` is a mathematical boundary; engineering designs leave transition-band margin and account for filter roll-off, jitter and quantisation.

## Discrete-time systems

A discrete-time LTI system is described by its impulse response `h[n]`; output is the convolution sum `y[n] = sum_k x[k] h[n-k]`. A system is causal when `h[n] = 0` for `n < 0` and BIBO stable when `sum_n |h[n]|` is finite. **FIR** filters have finite impulse responses and can be designed with linear phase; **IIR** filters use feedback, `sum_k a_k y[n-k] = sum_m b_m x[n-m]`, and can achieve sharp responses with fewer coefficients but require stability and phase checks [2].

## Worked example

Audio with content to 20 kHz is sampled at 44.1 kHz. The Nyquist frequency is 22.05 kHz, leaving only a 2.05 kHz transition band, so the anti-alias filter must pass 20 kHz and strongly attenuate by 22.05 kHz. A 24 kHz component present before sampling would alias to `44.1 - 24 = 20.1 kHz`; once digitised it is indistinguishable from a real 20.1 kHz tone. At the other extreme, sampling an 8 kHz-band signal at 48 kHz gives a 16 kHz Nyquist margin, relaxing analogue filter requirements at the cost of more samples [1].

## Common pitfalls

- Assuming a higher sample rate fixes an alias that already occurred.
- Forgetting that real signals are not perfectly band-limited; anti-alias filtering is mandatory.
- Treating "Nyquist frequency" and "Nyquist rate" as the same quantity.
- Applying an IIR filter without checking pole locations/stability and startup transients.

## Sources

- [MIT OpenCourseWare — Signals and Systems](https://ocw.mit.edu/courses/6-003-signals-and-systems-fall-2011/)
- [The Scientist and Engineer's Guide to DSP — ADC/DAC and sampling](https://dspguide.com/)