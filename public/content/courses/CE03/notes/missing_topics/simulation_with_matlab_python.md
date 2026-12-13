# Simulation with MATLAB and Python

Simulation turns a signal/system model into numerical evidence: generate a signal, apply an operation or filter, and compare the measured result with theory. It solves the verification problem for continuous-time mathematics that is tedious or impossible to evaluate by hand, but it introduces new failure modes — finite record length, discrete approximation of continuous frequencies, spectral leakage and numerical scaling. The correct workflow is **model -> implement -> predict a measurable invariant -> compare**, not merely plotting output [1].

## Python workflow

NumPy represents a sampled signal as an array with an explicit sampling interval; SciPy supplies convolution, correlation, FFT-based spectral tools and filter design. A minimal verification is:

```python
import numpy as np
from scipy import signal

fs, f0, n = 1000.0, 50.0, 1000          # 1 s record, 50 Hz tone
t = np.arange(n) / fs
x = np.sin(2*np.pi*f0*t)
X = np.fft.rfft(x * signal.windows.hann(n))
freq = np.fft.rfftfreq(n, d=1/fs)
assert abs(freq[np.argmax(np.abs(X))] - f0) < fs/n

b = signal.firwin(101, cutoff=100, fs=fs)  # linear-phase low-pass
y = signal.lfilter(b, [1.0], x)
print(np.max(np.abs(y[200:])))              # transient skipped
```

Here a rectangular window would spread energy across bins; the Hann window reduces leakage at the cost of wider main lobe. `rfft` exploits real-input symmetry, while `fftshift` centres the zero frequency for two-sided spectra. Amplitude must be normalised by the coherent gain when reporting physical units [1][2].

## MATLAB equivalents

MATLAB uses the same concepts: vectors for samples, `fft`/`fftshift` for spectra, `conv` for convolution, and toolbox routines such as `designfilt`, `freqz`, `filter` and `filtfilt`. `filtfilt` performs zero-phase forward-backward filtering offline; it must not be confused with a causal real-time filter because it uses future samples and changes the effective magnitude response. Python's `sosfilt`/`sosfiltfilt` correspond to second-order-section filtering and offline zero-phase filtering respectively.

## Verification habits

Check a sinusoid's measured frequency against `f0`, an LTI system's output against direct convolution for short sequences, and a filter's response against its specification (`freqz`). For difference equations, compare steady-state gain at a test frequency with `|H(e^{jw})|`. Record `fs`, sample count, window, scaling and random seed; a plot without these is not reproducible evidence. A simulation also cannot prove continuous-time behaviour outside the sampled/modeled regime: step-size, aliasing and solver tolerances must be checked [2].

## Common pitfalls

- Using `np.arange(0, T, dt)` without checking the actual endpoint/sample count.
- Treating FFT bin index as hertz; convert with `fftfreq` and `fs`.
- Forgetting that a finite record causes leakage and that filter startup is a transient.
- Using zero-phase offline filtering in a real-time design.
- Comparing a floating simulation to an ideal equation without tolerances.

## Sources

- [SciPy — Signal processing reference](https://docs.scipy.org/doc/scipy/reference/signal.html)
- [NumPy — FFT routines](https://numpy.org/doc/stable/reference/routines.fft.html)
- [MIT OpenCourseWare — Signals and Systems](https://ocw.mit.edu/courses/6-003-signals-and-systems-fall-2011/)