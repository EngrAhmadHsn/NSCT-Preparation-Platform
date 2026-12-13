# Relationships Between Variables

## Core idea

Studying **relationships between variables** asks whether changes in one variable are systematically associated with changes in another, and whether a third (confounding) variable explains the pattern. The visual tool is the **scatter plot**: each observation is a point at coordinates $(x_i,y_i)$, so direction, strength, linearity, clusters, and outliers are visible before any coefficient is computed. A scatter plot is the natural first check because a single summary number can be identical for radically different point clouds (NIST/SEMATECH scatter-plot material: https://www.itl.nist.gov/div898/handbook/eda/section3/scatterp.html).

## Mechanics: covariance and correlation

For paired observations $(x_i,y_i)$:

- **Covariance** $s_{xy}=\frac{1}{n-1}\sum_i (x_i-\bar x)(y_i-\bar y)$ measures joint variation. Positive values mean the variables tend to be above their means together; negative values mean one is above while the other is below. Its units are the product of the two variables' units, so its magnitude is not comparable across datasets.
- **Pearson correlation** standardizes covariance: $r=s_{xy}/(s_x s_y)$, giving a unit-free value in $[-1,1]$. $r=1$ or $-1$ means the points lie exactly on a line of positive or negative slope; $r=0$ means no *linear* association, not independence. Correlation is invariant to linear rescaling, so it is unaffected by changing units from metres to centimetres (R `cor` docs: https://stat.ethz.ch/R-manual/R-devel/library/stats/html/cor.html).
- **Spearman rank correlation** applies Pearson's formula to ranks, capturing monotone but non-linear relationships and reducing the influence of outliers.

Key properties and bounds:

1. $|r|\le 1$ by Cauchy-Schwarz applied to centred vectors.
2. $r^2$ (the coefficient of determination in simple linear regression) is the fraction of variance in $y$ explained by a linear fit on $x$.
3. For a simple linear regression $\hat y=a+bx$, $b=r\,s_y/s_x$ and $a=\bar y-b\bar x$; the fitted line always passes through $(\bar x,\bar y)$.
4. Correlation is sensitive to **restriction of range**, **mixtures of groups** (Simpson's paradox), and **outliers**, especially high-leverage points at extreme $x$.

## Minimal worked example (R)

```r
x <- c(1, 2, 3, 4, 5, 6)
y <- c(2, 2.5, 3.5, 4, 8, 8.5)
plot(x, y, pch = 19); abline(lm(y ~ x), col = "red")
cor(x, y)                 # Pearson, strongly positive
cov(x, y)                 # scale-dependent
cor(x, y, method = "spearman")
# Anscombe-style warning: one extreme point can drive r
y2 <- c(2, 2.5, 3.5, 4, 4.2, 20)
cor(x, y2)
```

A single scatter plot shows whether the last observation is part of the same mechanism; if it is a data-entry error, the correct action is to fix it, not to report a correlation computed with and without it and choose the more convenient value.

## Common pitfalls

- Interpreting association as causation; a third variable may drive both.
- Reporting $r$ without a scatter plot: non-linear U-shapes can give $r\approx0$ while a strong relationship exists.
- Pooling groups with different slopes; compute and plot within-group relationships and facets.
- Treating a high $r$ as proof of a good predictive model; it says nothing about calibration on new data.
- Using Pearson correlation on heavily tied, ordinal, or skewed data where ranks are more defensible.

## Sources

- NIST/SEMATECH e-Handbook, scatter plots and correlation: https://www.itl.nist.gov/div898/handbook/eda/section3/scatterp.html
- R `cor()` documentation (Pearson, Kendall, Spearman): https://stat.ethz.ch/R-manual/R-devel/library/stats/html/cor.html
- ggplot2 `geom_point()` and `geom_smooth()` references: https://ggplot2.tidyverse.org/reference/geom_point.html and https://ggplot2.tidyverse.org/reference/geom_smooth.html