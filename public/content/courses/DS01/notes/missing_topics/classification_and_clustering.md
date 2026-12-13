# Classification, Clustering, and Outlier Detection

## Classification types

**Classification** assigns an observation to a discrete class. Binary classification has two labels; multiclass problems have three or more mutually exclusive labels; multilabel problems allow several labels per instance; imbalanced classification has skewed class priors. Supervised classification learns from labeled examples and should be evaluated on data not used for fitting. Prediction scores may need calibration before being interpreted as probabilities. [1]

**Decision trees** recursively split attributes, using impurity reduction (Gini or entropy) and storing class distributions at leaves. They capture nonlinear interactions but overfit readily, so depth limits and pruning matter. **Naive Bayes** applies Bayes' theorem with conditional feature independence, $P(y|x)\propto P(y)\prod_jP(x_j|y)$, and is a strong high-dimensional text baseline with smoothing. **k-nearest neighbors (k-NN)** classifies by a vote among the $k$ closest training points; scaling and metric choice are essential, and prediction cost grows with stored data. **Support vector machines (SVMs)** find a maximum-margin boundary, permit slack for errors, and use kernels for nonlinear boundaries. These are standard estimators in scikit-learn's supervised-learning documentation. [1]

Evaluation uses a confusion matrix. Precision $=TP/(TP+FP)$ measures positive-prediction purity; recall $=TP/(TP+FN)$ measures positive coverage; $F_1$ is their harmonic mean. Accuracy alone is misleading under imbalance, and the test set must remain separate from model selection. [1]

## Unsupervised classification (clustering)

Clustering groups unlabeled objects by similarity, so "classes" are discovered structures rather than supplied labels. **k-means** minimizes within-cluster squared Euclidean distance by alternating assignment to the nearest centroid and centroid recomputation. It is scalable but sensitive to scaling, initialization, non-convex shapes, and outliers; k-means++ and multiple starts improve robustness. **k-median/k-medoid** methods use coordinate-wise medians or actual observations as centers and an $L_1$-type objective, reducing sensitivity to extreme values; k-medoids can work with a precomputed dissimilarity matrix. [2]

**Agglomerative hierarchical clustering** starts with singleton clusters and merges the closest pair under single, complete, average, or Ward linkage until one hierarchy remains; the dendrogram is cut to obtain clusters. **Divisive clustering** reverses this logic, starting with one cluster and recursively splitting it. Hierarchical methods expose multiscale structure but can be costly and cannot normally repair an early merge/split. **Kohonen self-organizing maps (SOMs)** arrange prototype vectors on a low-dimensional lattice: a best-matching unit and its neighbors move toward each input, yielding topology-preserving visualization and clustering. [2][3]

## Outlier and anomaly detection

An **outlier** is an observation markedly different from the rest; an **anomaly** may be a point, contextual event, or collective pattern with significance in the application. Methods include statistical tails and robust distances, distance/density methods, one-class models that learn a normal boundary, reconstruction-based models, and cluster-based methods that flag points far from centers. Contamination rate, threshold, and features determine the alert budget. Evaluation is difficult because labels are rare; precision@k, recall of known incidents, and analyst review are often more informative than accuracy. [4]

## Minimal example

With 990 legitimate and 10 fraudulent transactions, a fraud detector finds TP=6, FP=20, FN=4. Accuracy is misleadingly high, but precision $=6/26\approx0.231$ and recall $=6/10=0.60$. A k-means baseline might flag points with the largest distance to their centroid as anomalies, whereas a supervised classifier would use the fraud labels and a separately held-out evaluation set.

## Common pitfalls

- Treating cluster IDs as ground-truth classes or comparing them without an external/structural criterion.
- Running distance-based clustering or k-NN without scaling.
- Calling every outlier an error; anomalies can be valid rare discoveries.
- Tuning anomaly thresholds on the test set or ignoring the cost of false alarms.

## Sources

[1] scikit-learn, *Supervised learning and model evaluation*, https://scikit-learn.org/stable/modules/model_evaluation.html
[2] scikit-learn, *Clustering*, https://scikit-learn.org/stable/modules/clustering.html
[3] IBM, *What are self-organizing maps?*, https://www.ibm.com/think/topics/self-organizing-maps
[4] scikit-learn, *Novelty and outlier detection*, https://scikit-learn.org/stable/modules/outlier_detection.html