# Exploratory Data Analysis and Visualization Basics

## Core idea

Exploratory Data Analysis (EDA) is the discipline of inspecting a dataset *before* formal modelling: computing summaries, drawing graphs, and looking for structure, anomalies, and violated assumptions. Visualization is the main instrument of EDA because the human visual system detects position, length, slope, and colour differences faster than it scans numeric tables. The goal is not a polished presentation graphic but rapid iteration over many rough views, each of which suggests a transformation or a hypothesis worth checking (R for Data Science, EDA chapter: https://r4ds.hadley.nz/EDA.html). The classic EDA loop is: **generate a question -> visualize -> transform/model -> refine the question**.

## Building blocks and basic operations

Every exploratory graph is assembled from a small grammar: **data** (a tidy table: one row per observation, one column per variable), **aesthetic mappings** (which variable controls x position, y position, colour, size, shape), **geometric objects** (points, bars, lines), and optional **scales/facets/coordinates** (ggplot2 reference: https://ggplot2.tidyverse.org/reference/index.html). A third component is the **statistical transformation** the layer applies before drawing, e.g. `stat = "count"` for a bar chart versus `stat = "identity"` for pre-computed heights. This layered grammar lets one change a mapping (colour by group) without changing the underlying data.

The recurring EDA operations on the data itself are:

- **Subsetting/filtering**: keep rows satisfying a predicate to isolate regimes (e.g. one year, one region).
- **Transformation**: log or standardize a skewed variable; derive ratios and rates from raw counts.
- **Sorting/ranking**: order categories by a statistic so bar charts are readable.
- **Aggregation/grouping**: split by a categorical variable, compute a summary, recombine (split-apply-combine).
- **Reshaping**: pivot between wide and long form so that each plotted quantity is a column.

## Types of exploratory graphs

Choose the graph by variable roles, not by habit. For **one continuous variable**: histogram, density estimate, box plot, or ECDF; these expose centre, spread, skew, modality, and gaps. For **one categorical variable**: a bar chart of counts or proportions. For **two continuous variables**: a scatter plot, often with a smoother; for **one continuous + one categorical**: side-by-side box plots or faceted histograms; for **two categorical**: stacked/dodged bars or a tile/heat map of counts. For **many variables**: a scatter-plot matrix, parallel coordinates, or small multiples (facets). The NIST/SEMATECH e-Handbook catalogues these graphical EDA techniques with their assumptions (https://www.itl.nist.gov/div898/handbook/eda/section1/eda11.html).

## Minimal worked example (R)

```r
library(ggplot2)
d <- data.frame(grp = rep(c("A", "B"), each = 6),
                x = c(1, 2, 2, 3, 4, 9, 1, 2, 3, 3, 4, 5),
                y = c(2, 2.5, 3, 3.2, 4, 8.5, 1, 1.5, 2, 3, 4, 5))
ggplot(d, aes(x, y, colour = grp)) + geom_point() + geom_smooth(method = "lm", se = FALSE)
ggplot(d, aes(grp, x, fill = grp)) + geom_boxplot()
```

The scatter plot reveals one high-leverage point (9, 8.5) that will dominate any least-squares fit; the box plot compares group centres and spreads without assuming a line. A single pair of plots thus motivates both an outlier check and a grouped comparison.

## Common pitfalls

- Treating a bar chart of raw counts as comparable when group sizes differ; plot rates or proportions.
- Overplotting thousands of points hides density; use alpha blending, binning (`geom_hex`), or sampling.
- Dual y-axes and 3-D effects distort perceived slopes; prefer facets on a common scale.
- Drawing conclusions from one view: a bimodal histogram can look unimodal under a different bin width.
- Plotting before validating keys, units, missing-value codes, and duplicated rows; summary statistics come first.

## Sources

- R for Data Science (2e), "Exploratory Data Analysis": https://r4ds.hadley.nz/EDA.html
- ggplot2 reference (grammar of graphics layers, geoms, stats): https://ggplot2.tidyverse.org/reference/index.html
- NIST/SEMATECH e-Handbook of Statistical Methods, EDA techniques: https://www.itl.nist.gov/div898/handbook/eda/section1/eda11.html