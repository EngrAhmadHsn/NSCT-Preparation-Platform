# Summarizing and Visualizing Distributions

## Core idea

A distribution summary compresses a variable into numbers that describe **location, spread, shape, and tail behaviour**; a distributional graph shows the same information while preserving features that numbers hide, such as gaps and multiple modes. For one variable (a *univariate* summary) the core quantities are the mean, median, variance, quantiles, and skewness. For several variables (*multidimensional* summaries) the same idea extends to group-wise summaries, cross-tabulations, covariance matrices, and conditional distributions computed within categories. The purpose is comparison: a summary lets you compare 50 groups, and a graph lets you compare the shape of each group's data.

## Mechanics

For observations $x_1,\dots,x_n$ with mean $\bar x$:

- **Variance / standard deviation**: $s^2 = \frac{1}{n-1}\sum_i (x_i-\bar x)^2$, $s=\sqrt{s^2}$. The denominator $n-1$ (Bessel correction) makes $s^2$ unbiased for a population variance. Variance is in squared units; standard deviation restores the original units.
- **Five-number summary**: minimum, first quartile $Q_1$, median, third quartile $Q_3$, maximum. The median is the 50th percentile; quartiles split the ordered data into four roughly equal parts. The **IQR** is $Q_3-Q_1$. R's `fivenum()` returns exactly these five values, while `summary()` uses a different quantile algorithm for $Q_1$ and $Q_3$ (R stats docs: https://stat.ethz.ch/R-manual/R-devel/library/stats/html/quantile.html).
- **Box plot**: a box from $Q_1$ to $Q_3$ with a line at the median; whiskers extend to the most extreme points within $1.5\,\mathrm{IQR}$ of the box; points beyond are drawn individually. The 1.5-IQR rule is a flagging convention, not a proof of error (R graphics docs: https://stat.ethz.ch/R-manual/R-devel/library/graphics/html/boxplot.html).
- **Histogram**: partition the range into bins of width $h$ and draw bars of height equal to count or density. For density scaling, bar area equals relative frequency, so total area is 1 and the plot is comparable with a density curve. Small $h$ gives noisy bars; large $h$ hides modes. A common default is Sturges' rule $k=\lceil \log_2 n\rceil+1$ bins (R `hist` docs: https://stat.ethz.ch/R-manual/R-devel/library/graphics/html/hist.html).
- **Bar plot**: for categorical variables; bar heights are counts or proportions with gaps between bars, because the x-axis has no numeric scale. Do not use bars for a continuous variable unless it is binned.
- **Outliers**: values far from the bulk. Investigate them rather than delete them: they may be data-entry errors, a different population, or the most important observation.

## Minimal worked example (R)

```r
x <- c(2, 3, 3, 4, 4, 4, 5, 5, 6, 20)
fivenum(x)                      # 2  3  4  5 20  -> median 4, IQR 2
mean(x); var(x)                 # 5.5 ; 32.72 (mean pulled up by 20)
boxplot(x, horizontal = TRUE)   # 20 is flagged: 20 > Q3 + 1.5*IQR = 8
hist(x, breaks = "Sturges", freq = FALSE)
```

The mean (5.5) exceeds every typical observation because it is not robust; the median (4) and IQR (2) are barely affected by the value 20. This is why skewed data are summarized with median/IQR and drawn with box plots or histograms rather than mean/SD alone.

## Common pitfalls

- Reporting mean and SD for skewed data; SD is in the same units but assumes nothing by itself, yet it is dominated by extremes.
- Confusing a histogram (continuous bins, no gaps) with a bar chart (categories, gaps).
- Choosing bin width to force a desired story; always try several widths.
- Treating box-plot "outliers" as errors to remove automatically; the rule flags about 0.7% of normal data by design.
- Comparing histograms with different bin widths or counts instead of density scaling; use `freq = FALSE`.

## Sources

- R `quantile()` documentation (quantile types, percentiles): https://stat.ethz.ch/R-manual/R-devel/library/stats/html/quantile.html
- R `boxplot()` documentation (1.5 IQR rule): https://stat.ethz.ch/R-manual/R-devel/library/graphics/html/boxplot.html
- R `hist()` documentation (breaks, density scaling): https://stat.ethz.ch/R-manual/R-devel/library/graphics/html/hist.html
- ggplot2 histogram reference: https://ggplot2.tidyverse.org/reference/geom_histogram.html