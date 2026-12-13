# Estimation and Hypothesis Testing

## Core idea

**Estimation** uses sample data to infer an unknown population quantity $\theta$ (a mean, proportion, rate, or regression coefficient). A **point estimate** is a single number; an **interval estimate** quantifies uncertainty around it. **Hypothesis testing** formalizes a decision between two competing claims: a null hypothesis $H_0$ (no effect/no difference) and an alternative $H_1$. The two frameworks are dual: a 95% confidence interval contains exactly those parameter values that a two-sided test at $\alpha=0.05$ would not reject.

## Mechanics

For an estimator $\hat\theta$, its **standard error** $\mathrm{SE}(\hat\theta)$ is the standard deviation of $\hat\theta$ over repeated samples. Under regularity conditions, the sampling distribution is approximately normal, giving the Wald interval $\hat\theta\pm z_{1-\alpha/2}\,\mathrm{SE}(\hat\theta)$, with $z_{0.975}=1.96$ for 95% confidence (MIT 18.05 lecture notes index: https://ocw.mit.edu/courses/18-05-introduction-to-probability-and-statistics-spring-2022/resources/lecture-notes/). For a mean with unknown variance, replace $z$ by the heavier-tailed Student $t$ critical value with $n-1$ degrees of freedom.

A test proceeds as follows:

1. State $H_0$, $H_1$, and $\alpha$ before looking at the result.
2. Compute a **test statistic** measuring distance from $H_0$ in SE units, e.g. $t=(\bar x-\mu_0)/(s/\sqrt n)$.
3. Compute the **p-value**: the probability, assuming $H_0$ is true, of a statistic at least as extreme as observed. The p-value is *not* the probability that $H_0$ is true.
4. Reject $H_0$ if $p<\alpha$; otherwise fail to reject (which is not proof of $H_0$).

Two error types trade off: **Type I error** (false positive) has probability $\alpha$; **Type II error** (false negative) has probability $\beta$, and **power** $=1-\beta$ increases with effect size, sample size, and $\alpha$. Common tests include the one-/two-sample $t$-test for means, paired $t$-test for matched differences, chi-square test for independence in contingency tables, and proportion tests (R `t.test`, `prop.test`, `chisq.test` docs: https://stat.ethz.ch/R-manual/R-devel/library/stats/html/t.test.html, https://stat.ethz.ch/R-manual/R-devel/library/stats/html/prop.test.html, https://stat.ethz.ch/R-manual/R-devel/library/stats/html/chisq.test.html). Test selection depends on the variable type and design, not on whichever test gives significance.

## Minimal worked example (R)

```r
before <- c(72, 68, 75, 70, 74, 69)
after  <- c(74, 70, 76, 73, 77, 71)
t.test(after, before, paired = TRUE, conf.level = 0.95)
# H0: mean change = 0. The paired design removes between-person variability,
# increasing power relative to an unpaired two-sample test on the same data.
```

If the output gives $t=4.2$ on 5 df, $p\approx0.008$, and a 95% CI for the mean change of $[0.7, 4.0]$, the data reject $H_0$ at 0.05, and the interval reports effect size in original units. The CI, unlike the p-value, shows that the plausible improvement ranges from small to moderate.

## Common pitfalls

- Interpreting $p=0.04$ as a 4% chance that $H_0$ is true; it is a tail probability under $H_0$.
- Running many tests and reporting only the significant ones; use multiplicity control (e.g. Bonferroni or false-discovery-rate adjustment).
- Treating statistical significance as practical importance; with large $n$, trivial effects become significant.
- Using an unpaired test for paired data, or a $t$-test on heavily skewed small samples where a rank/permutation method is safer.
- Optional stopping: peeking repeatedly and stopping when $p<0.05$ inflates Type I error above the nominal $\alpha$.

## Sources

- MIT OpenCourseWare 18.05, lecture notes (estimation, confidence intervals, hypothesis tests): https://ocw.mit.edu/courses/18-05-introduction-to-probability-and-statistics-spring-2022/resources/lecture-notes/
- R `t.test()` documentation: https://stat.ethz.ch/R-manual/R-devel/library/stats/html/t.test.html
- R `prop.test()` documentation: https://stat.ethz.ch/R-manual/R-devel/library/stats/html/prop.test.html
- R `chisq.test()` documentation: https://stat.ethz.ch/R-manual/R-devel/library/stats/html/chisq.test.html