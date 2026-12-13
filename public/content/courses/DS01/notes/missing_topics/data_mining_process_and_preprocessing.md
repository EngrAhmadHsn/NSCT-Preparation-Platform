# Data Mining Process and Preprocessing

**Data mining** is the nontrivial extraction of valid, previously unknown, potentially useful, and understandable patterns from data. It sits within **knowledge discovery in databases (KDD)**, whose broader workflow includes selection, preprocessing, transformation, mining, and interpretation/evaluation. A model is not automatically knowledge: a discovered pattern must be assessed for validity, novelty, usefulness, and actionability, and then communicated to stakeholders. IBM's overview similarly emphasizes finding patterns and relationships that support prediction and decision-making. [1]

## The process

1. **Define the problem and success criterion.** Specify the decision, target population, unit of analysis, prediction horizon, and costs of errors before choosing an algorithm.
2. **Select and integrate data.** Identify relevant tables, events, and attributes; join sources using documented keys and timestamps.
3. **Preprocess and clean.** Handle missing values, noise, duplicates, inconsistent categories, and outliers. Preserve provenance because cleaning choices affect the population to which results apply.
4. **Transform and reduce.** Construct features, normalize or standardize, encode categories, discretize when justified, and reduce dimensionality or sample volume while retaining information needed for the task.
5. **Mine.** Apply classification, regression, clustering, association mining, anomaly detection, or sequence/graph analysis.
6. **Evaluate and deploy.** Compare against simple baselines using appropriate held-out data, test stability and subgroup behavior, and monitor drift after deployment. A high score on the same data used for fitting or tuning is not evidence of generalization. [1]

## Summary statistics and data quality

For attribute $x_1,\dots,x_n$, the mean $\bar x=n^{-1}\sum_ix_i$ measures central location but is sensitive to extremes. The median and quartiles are order statistics and support robust summaries; the interquartile range $IQR=Q_3-Q_1$ measures spread. Variance $s^2=(n-1)^{-1}\sum_i(x_i-\bar x)^2$ and standard deviation $s$ summarize squared dispersion around the mean. The rule $|x-\bar x|>3s$ is only a heuristic, not a universal outlier definition. Covariance and Pearson correlation describe linear co-movement; zero correlation does not establish independence. Histograms, box plots, and scatter plots reveal skew, multimodality, gaps, and nonlinear structure that summary scalars hide. [2]

For categorical variables, report frequencies and proportions, not means. Class imbalance should be measured before classification: with 1% positives, a constant negative classifier has 99% accuracy yet no positive-class recall. Summary statistics must therefore be paired with the task's error costs.

## Minimal worked example

For `age = [20, 22, 21, 23, 200]`, $\bar x=47.2$ and the median is $22$; the mean is distorted by an implausible value. A defensible workflow flags 200 for source verification, records whether it is corrected, treated as missing, or retained, and recomputes summaries. Standardization $z=(x-\bar x)/s$ should be fitted on training data only, then applied to validation/test data, otherwise information leaks across the evaluation boundary. [2]

## Common pitfalls

- Treating data cleaning as a one-time cosmetic step rather than a documented modeling decision.
- Reporting only accuracy on imbalanced classes or evaluating on training records.
- Computing means and correlations without inspecting distributions and data types.
- Deleting every outlier: some are errors, but others are the rare events the project must detect.

## Sources

[1] IBM, *What is data mining?*, https://www.ibm.com/think/topics/data-mining
[2] IBM, *What is data preprocessing?*, https://www.ibm.com/think/topics/data-preprocessing