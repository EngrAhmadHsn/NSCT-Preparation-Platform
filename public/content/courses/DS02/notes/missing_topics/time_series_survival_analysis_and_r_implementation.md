# Time Series, Survival Analysis, and R Implementation

## Core idea

A **time series** is a sequence of observations indexed in time order, $y_1,\dots,y_T$. Order is information: shuffling destroys it. The goal is to describe the components - trend, seasonality, cycles, and residual noise - and often to forecast. A **survival analysis** dataset records, for each subject, a time $T$ and an event indicator $\delta$ (1 = event observed, 0 = right-censored). Censoring means the event had not occurred by last contact, so the event time is only known to exceed the observed time. Survival methods are needed because dropping censored subjects or treating censoring times as event times biases estimates (R `survival` package vignette: https://cran.r-project.org/web/packages/survival/vignettes/survival.pdf).

## Mechanics

**Time series.** A series is decomposed as $y_t = T_t + S_t + R_t$ (additive) or $y_t=T_tS_tR_t$ (multiplicative, when seasonal amplitude grows with level). **Trend** is the long-run movement, **seasonality** is a fixed-period repetition (e.g. 12 months), and **autocorrelation** is correlation of the series with its own lags; the ACF plot is the basic diagnostic (R `stl` and `acf` docs: https://stat.ethz.ch/R-manual/R-devel/library/stats/html/stl.html, https://stat.ethz.ch/R-manual/R-devel/library/stats/html/acf.html). Forecasting workflows separate training and test periods in time order: a model that predicts the future must be evaluated on later data, never on random folds. Simple baselines are the mean, naive (last value), seasonal naive (last season's value), and drift methods; they are the benchmark any complex model must beat. Exponential smoothing gives more weight to recent observations; ARIMA models the autocorrelation of a (possibly differenced) series. Prediction intervals widen with horizon because uncertainty accumulates.

**Survival.** Let $S(t)=P(T>t)$ be the survival function. With censoring, the **Kaplan-Meier estimator** is $\hat S(t)=\prod_{t_i\le t}\left(1-\frac{d_i}{n_i}\right)$, where $d_i$ events occur among $n_i$ subjects still at risk just before $t_i$. It is a step function that drops only at observed event times; censored subjects leave the risk set without causing a drop (R `survfit` docs: https://stat.ethz.ch/R-manual/R-devel/library/survival/html/survfit.html). The **hazard** $h(t)=f(t)/S(t)$ is the instantaneous event rate among survivors; the cumulative hazard is $H(t)=-\log S(t)$. The **log-rank test** compares survival curves between groups under the null of equal hazards, and Cox proportional hazards regression models $h(t\mid x)=h_0(t)\exp(\beta^\top x)$: a hazard ratio $e^{\beta_j}$ is multiplicative and assumed constant over time (R `survdiff`, `Surv` docs: https://stat.ethz.ch/R-manual/R-devel/library/survival/html/survdiff.html, https://stat.ethz.ch/R-manual/R-devel/library/survival/html/Surv.html).

## Minimal worked example (R)

```r
# Time series
y <- AirPassengers
plot(y); plot(stl(log(y), s.window = "periodic"))
fit <- HoltWinters(log(y)); plot(forecast::forecast(fit, h = 12))

# Survival
library(survival)
fit <- survfit(Surv(time, status) ~ sex, data = lung)
plot(fit, col = 1:2, xlab = "Days", ylab = "Survival probability")
survdiff(Surv(time, status) ~ sex, data = lung)
```

## Common pitfalls

- Random train/test splits for time series leak future information into training.
- Ignoring censoring or treating censored times as events; both bias survival estimates.
- Comparing Kaplan-Meier curves at a single time by eye instead of using the log-rank test and confidence bands.
- Assuming proportional hazards without checking; a crossing-curves plot suggests violation.
- Forecasting on the raw scale when variance grows with the level; a log transform stabilizes it.

## Sources

- R `survival` package vignette: https://cran.r-project.org/web/packages/survival/vignettes/survival.pdf
- R `survfit()` (Kaplan-Meier) documentation: https://stat.ethz.ch/R-manual/R-devel/library/survival/html/survfit.html
- R `stl()` and `acf()` documentation: https://stat.ethz.ch/R-manual/R-devel/library/stats/html/stl.html and https://stat.ethz.ch/R-manual/R-devel/library/stats/html/acf.html
- Hyndman, `forecast` package for R (time-series modelling and evaluation): https://pkg.robjhyndman.com/forecast/
- NIST/SEMATECH e-Handbook, time-series modelling: https://www.itl.nist.gov/div898/handbook/pmc/section4/pmc4.htm