# Fourier Series and Fourier Transform

## Definition and Problem

Fourier analysis represents a signal as a superposition of sinusoids or complex exponentials, converting time-domain problems into frequency-domain algebra. A periodic signal with period T0 and fundamental frequency w0 = 2 pi / T0 has a Fourier series, while an aperiodic finite-energy signal is described by the Fourier transform. The problem it solves is decomposition: complicated waveforms become a spectrum of amplitudes and phases, and operations that are hard in time (convolution, modulation, filtering) become simple multiplication in frequency. The spectrum also exposes bandwidth, which governs how much channel capacity or sampling rate a signal requires.

## Mechanics and Equations

For a periodic x(t), the exponential Fourier series is x(t) = sum over k of c_k e^(j k w0 t), where c_k = (1/T0) integral over one period of x(t) e^(-j k w0 t) dt. The coefficients satisfy conjugate symmetry for real signals, and Parseval's relation states that average power equals the sum of |c_k|^2. For an aperiodic signal, the continuous-time Fourier transform (CTFT) is X(jw) = integral of x(t) e^(-j w t) dt, with inverse x(t) = (1/2 pi) integral of X(jw) e^(j w t) dw. Key properties are linearity, time shift x(t - t0) gives e^(-j w t0) X(jw), time scaling x(at) gives (1/|a|) X(jw/a), differentiation giving jw X(jw), and convolution: x(t) * h(t) transforms to X(jw) H(jw). Parseval's theorem for energy signals states that integral of |x(t)|^2 dt = (1/2 pi) integral of |X(jw)|^2 dw, so energy is preserved across domains. Dual to convolution, multiplication in time corresponds to convolution in frequency, which is the mathematical basis of amplitude modulation. Bandwidth is the width of the frequency interval containing significant spectral content; an ideal band-limited signal occupies |w| <= W. These properties and conventions are presented in MIT's signals and systems course materials [MIT OCW RES.6.007](https://ocw.mit.edu/courses/res-6-007-signals-and-systems-spring-2011/).

## Worked Example: Rectangular Pulse

Let x(t) = rect(t/T), equal to 1 for |t| < T/2 and zero elsewhere. Its transform is X(jw) = integral from -T/2 to T/2 of e^(-j w t) dt = T sinc(wT/2), where sinc(u) = sin(u)/u. The spectrum has a main lobe of width 4 pi / T between its first zero crossings at w = +/- 2 pi / T, and decaying side lobes. This shows the inverse relationship between pulse duration and bandwidth: halving T doubles the occupied bandwidth. The same pair gives the exponential example. For x(t) = e^(-a t) u(t) with a > 0, X(jw) = 1/(a + jw), with magnitude 1/sqrt(a^2 + w^2), a one-pole low-pass shape whose 3 dB bandwidth is w = a. Energy check via Parseval: integral of e^(-2 a t) dt from 0 to infinity is 1/(2a), and the frequency-domain integral of 1/(a^2 + w^2) over all w divided by 2 pi is also 1/(2a).

## Pitfalls

The Fourier transform does not converge for every signal; growing exponentials and many periodic signals require distributions such as the Dirac delta, so a constant has transform 2 pi delta(w), not a finite function. Confusing the radian-frequency axis w with hertz f introduces factors of 2 pi in bandwidth and sampling calculations. Time scaling is a frequent trap: compressing a signal in time expands its spectrum by the reciprocal factor. Finally, truncation in time creates spectral leakage and ringing (the Gibbs phenomenon near discontinuities); a rectangular window's sinc sidelobes decay slowly, so practical spectral analysis uses tapered windows and interprets finite-record spectra with care.

## Sources

- https://ocw.mit.edu/courses/res-6-007-signals-and-systems-spring-2011/
- https://ocw.mit.edu/courses/6-003-signals-and-systems-fall-2011/
- https://see.stanford.edu/Course/EE261