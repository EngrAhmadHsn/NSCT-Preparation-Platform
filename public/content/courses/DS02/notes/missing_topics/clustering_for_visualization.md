# Clustering for Visualization

## Core idea

Clustering is **unsupervised learning**: partition $n$ observations into groups so that points within a group are similar and points across groups are dissimilar, without using a label. In a visualization workflow clustering serves two purposes: (1) *structure discovery* - checking whether a scatter plot or heat map contains natural subgroups; and (2) *visual compression* - replacing many points by cluster representatives or colouring a plot by cluster. Because no ground truth is supplied, the result is a hypothesis about structure, not proof that the groups are real.

## Mechanics

**Distance and scaling.** Both methods below require a dissimilarity, usually Euclidean $d(x,y)=\sqrt{\sum_j (x_j-y_j)^2}$. Variables measured in large units dominate this distance, so standardize columns first (mean 0, SD 1) or use a domain-appropriate metric. R's `dist()` computes the pairwise matrix used by hierarchical clustering (https://stat.ethz.ch/R-manual/R-devel/library/stats/html/dist.html).

**K-means.** Choose $k$, initialize $k$ centroids, then repeat until assignments stop changing:

1. Assign each point to its nearest centroid.
2. Replace each centroid by the mean of its assigned points.

Each step minimizes the within-cluster sum of squares $W=\sum_{c}\sum_{x\in C_c}\|x-\mu_c\|^2$, so $W$ never increases; the algorithm converges in finitely many steps but only to a **local** optimum. K-means is Lloyd's algorithm; the problem itself is NP-hard in general dimension, so multiple random starts (`nstart`) are used and the best (lowest-$W$) solution is kept. It assumes roughly convex, similarly scaled, similarly sized clusters and is sensitive to outliers (R `kmeans` docs: https://stat.ethz.ch/R-manual/R-devel/library/stats/html/kmeans.html).

**Hierarchical clustering.** Agglomerative (bottom-up) clustering starts with each point as its own cluster and repeatedly merges the closest pair until one cluster remains. The merge heights form a **dendrogram**, a tree that can be cut at any level to obtain $k$ clusters (`cutree`). The "closest pair" depends on the **linkage**: single linkage uses minimum pairwise distance (chaining, elongated clusters), complete linkage uses maximum distance (compact clusters), average linkage uses the mean, and Ward's method merges the pair that least increases $W$, usually giving compact, roughly equal clusters. Cutting the dendrogram does not require rerunning the algorithm, unlike k-means (R `hclust` docs: https://stat.ethz.ch/R-manual/R-devel/library/stats/html/hclust.html).

**Choosing and validating $k$.** There is no universally correct $k$. Inspect the dendrogram, the elbow of $W$ versus $k$, silhouette width (how much closer a point is to its own cluster than to the next nearest), and - most importantly for visualization - whether the clusters are stable under resampling and interpretable in the original units.

## Minimal worked example (R)

```r
d <- scale(mtcars[, c("mpg", "hp", "wt")])
set.seed(1)
km <- kmeans(d, centers = 3, nstart = 25)
plot(mtcars$wt, mtcars$mpg, col = km$cluster, pch = 19)
hc <- hclust(dist(d), method = "ward.D2")
plot(hc); rect.hclust(hc, k = 3)
table(km$cluster, cutree(hc, k = 3))
```

## Common pitfalls

- Clustering unscaled variables, so the largest-unit column silently determines the groups.
- Treating k-means clusters as stable facts; a different seed or $k$ can change them completely.
- Reading a dendrogram's horizontal axis as distance; only the merge heights encode dissimilarity.
- Using clustering on categorical data with Euclidean distance; use an appropriate dissimilarity (e.g. Gower) instead.
- Choosing $k$ to match a desired story rather than stability, silhouette, and subject-matter meaning.

## Sources

- R `kmeans()` documentation (algorithm, `nstart`, objective): https://stat.ethz.ch/R-manual/R-devel/library/stats/html/kmeans.html
- R `hclust()` documentation (agglomerative clustering, linkage methods): https://stat.ethz.ch/R-manual/R-devel/library/stats/html/hclust.html
- R `dist()` documentation (distance/dissimilarity matrices): https://stat.ethz.ch/R-manual/R-devel/library/stats/html/dist.html
- Stanford CS229 notes, unsupervised learning and k-means: https://cs229.stanford.edu/notes2020spring/cs229-notes7a.pdf