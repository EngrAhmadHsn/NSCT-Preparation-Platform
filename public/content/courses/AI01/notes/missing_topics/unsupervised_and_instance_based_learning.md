# Unsupervised and Instance-Based Learning

**Unsupervised learning** discovers structure in unlabeled observations $\{x_i\}_{i=1}^n$, while instance-based learning postpones most computation until prediction. The central choice is a representation and distance/similarity measure: Euclidean distance is common after scaling, but it is not automatically meaningful for mixed, sparse, or high-dimensional data. scikit-learn's clustering and neighbor documentation gives standard formulations. [1][2]

## Hierarchical agglomerative clustering (HAC)

HAC starts with each point as its own cluster and repeatedly merges the closest pair until one cluster remains, producing a **dendrogram**. Cutting the dendrogram at a chosen height yields a flat partition. For clusters $A,B$, common linkage criteria are single linkage $d(A,B)=\min_{a\in A,b\in B}d(a,b)$, complete linkage (maximum pairwise distance), and average linkage (mean pairwise distance); Ward linkage merges the pair causing the smallest increase in within-cluster sum of squares. Single linkage can chain elongated clusters, whereas complete linkage favors compact clusters but is sensitive to outliers. A naive implementation costs $O(n^3)$ time and $O(n^2)$ memory, though optimized variants reduce time for some linkages. [1]

## k-means partitional clustering

**k-means** partitions $n$ points into $k$ clusters by minimizing within-cluster sum of squares:
$$J=\sum_{j=1}^{k}\sum_{x_i\in C_j}\|x_i-\mu_j\|_2^2.$$
Lloyd's algorithm alternates (1) assigning each point to its nearest centroid and (2) replacing each centroid by its cluster mean. Both steps cannot increase $J$, so the procedure converges to a local optimum in finitely many assignments; it is not guaranteed to find the global optimum. k-means++ initialization spreads initial centers to improve expected behavior. Standard Lloyd iterations cost $O(nkd)$ for $d$ features, and multiple restarts are usual. The method assumes roughly convex, similarly scaled clusters and a meaningful Euclidean metric. [1]

## Self-organizing maps (SOM)

A **Kohonen SOM** is an unsupervised neural model that maps input vectors to a usually two-dimensional lattice of prototype units, preserving neighborhood relations. For input $x$, find the best-matching unit (BMU) $c=\arg\min_j\|x-w_j\|$, then update units in its neighborhood:
$$w_j\leftarrow w_j+\eta(t)h_{cj}(t)(x-w_j).$$
The learning rate $\eta(t)$ and neighborhood radius shrink over training, so early iterations organize globally and later iterations fine-tune locally. SOMs support visualization and topology-preserving projection; their result depends on lattice size, initialization, neighborhood function, and schedule. [3]

## k-nearest-neighbor (k-NN)

**k-NN** stores the training set and classifies/regresses a query using the $k$ closest examples. Classification uses majority vote (optionally distance-weighted); regression averages targets. With a suitable metric, $k$ controls bias-variance: $k=1$ has low bias but high variance, while large $k$ smooths predictions. Feature scaling is critical because coordinates with large units dominate distance. Prediction can require $O(nd)$ distance work by brute force, and tree-based indexes help only in favorable dimensions; k-D trees and ball trees degrade toward exhaustive search in high dimensions (the curse of dimensionality). k is a hyperparameter selected by validation, not by training-set fit. [2]

## Minimal example

For two-dimensional points after standardization, suppose a query's three nearest neighbors have labels `cat, dog, cat`. With $k=3$ and equal weights, the prediction is `cat`; with $k=5$, two additional `dog` neighbors can change it to `dog`. For k-means with initial centroids $0$ and $10$ on values $\{1,2,8,9\}$, assignments are $\{1,2\}$ and $\{8,9\}$, and updated centroids are $1.5$ and $8.5$.

## Common pitfalls

- Running k-means without feature scaling or comparing solutions using only one random seed.
- Choosing $k$ or a dendrogram cut without external validation or domain interpretation.
- Treating SOM grid adjacency as proof of true manifold structure.
- Using k-NN with irrelevant dimensions, inappropriate distance, or an over-small $k$ on noisy data.

## Sources

[1] scikit-learn, *Clustering*, https://scikit-learn.org/stable/modules/clustering.html
[2] scikit-learn, *Nearest Neighbors*, https://scikit-learn.org/stable/modules/neighbors.html
[3] IBM, *What are self-organizing maps?*, https://www.ibm.com/think/topics/self-organizing-maps