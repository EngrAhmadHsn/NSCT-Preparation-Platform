# Supervised Learning Models

**Supervised learning** learns a mapping $f:X\rightarrow Y$ from labeled pairs $(x_i,y_i)$. Regression predicts continuous targets; classification predicts discrete labels. A model is useful only if it generalizes to unseen data, so a validation/test split or resampling estimate is as important as the training algorithm. [1]

## Core mechanics

**Linear regression** models $\hat y=w^Tx+b$ and ordinarily minimizes residual sum of squares $\sum_i(y_i-\hat y_i)^2$, giving a convex quadratic objective. **Logistic regression** instead models $P(y=1|x)=\sigma(w^Tx+b)$, where $\sigma(z)=1/(1+e^{-z})$, and maximizes the Bernoulli log-likelihood; its decision boundary is linear in the chosen features. Regularization adds a penalty such as $\lambda\|w\|_2^2$ to reduce variance. [2]

A **decision tree** recursively partitions feature space. Classification splits commonly maximize information gain, equivalently reducing entropy $H(S)=-\sum_k p_k\log_2p_k$, or reduce Gini impurity $\sum_k p_k(1-p_k)$. Leaves store a class distribution or majority class. Trees are interpretable and handle nonlinear interactions, but unrestricted depth can memorize training noise. [3]

**Naive Bayes** applies Bayes' rule with a conditional-independence assumption:
$$P(y|x)\propto P(y)\prod_j P(x_j|y).$$
Gaussian, multinomial, and Bernoulli variants suit continuous, count, and binary features. Despite the strong independence assumption, training is fast and classification often works well in high-dimensional text problems. Laplace/additive smoothing prevents zero probabilities for unseen feature-category combinations. [4]

An **artificial neural network (ANN)** composes affine transforms and nonlinear activations: $a^{(l+1)}=g(W^{(l+a^{(l)})}+b^{(l)})$. Hidden layers learn distributed representations; gradient descent with backpropagation applies the chain rule to minimize a loss. Depth, width, initialization, learning rate, and regularization control optimization and capacity. [5]

A **support vector machine (SVM)** seeks a maximum-margin separator. For labels $y_i\in\{-1,+1\}$, the hard-margin primal minimizes $\tfrac12\|w\|^2$ subject to $y_i(w^Tx_i+b)\ge1$; support vectors are the active constraints. Soft margins permit slack for noisy data, while kernels replace inner products with $K(x_i,x_j)$ to construct nonlinear boundaries without explicitly enumerating transformed features. [6]

## Accuracy, noise, overfitting, and pruning

**Overfitting** means low training error but poor generalization; underfitting reflects excessive bias. Learning curves, cross-validation, and a held-out test set diagnose the gap. Mitigations include more representative data, early stopping, regularization, and tree **pruning**. Reduced-error pruning removes a subtree when validation accuracy does not worsen; cost-complexity pruning balances misclassification against tree size. Noisy labels and attribute errors can distort splits, probabilities, margins, and likelihood estimates, so robust validation and sometimes data cleaning are necessary. [3]

For a confusion matrix with TP, TN, FP, FN: accuracy $=(TP+TN)/(TP+TN+FP+FN)$, precision $=TP/(TP+FP)$, recall $=TP/(TP+FN)$, and $F_1=2PR/(P+R)$. Accuracy is misleading under class imbalance; ROC-AUC summarizes ranking across thresholds, while stratified cross-validation gives a more reliable estimate when prevalence matters. [1]

## Minimal example

For 90 negatives and 10 positives, always predicting negative gives 90% accuracy but zero recall and zero $F_1$ for the positive class. If a classifier yields TP=8, FP=2, TN=88, FN=2, then accuracy $=96/100=0.96$, precision $=8/10=0.80$, and recall $=8/10=0.80$, so $F_1=0.80$.

## Common pitfalls

- Evaluating on training data reports resubstitution performance, not generalization.
- Applying preprocessing before cross-validation leaks validation information into training.
- Assuming Naive Bayes independence is literally true; correlated features can distort posterior probabilities.
- Interpreting SVM decision values as calibrated probabilities without calibration.

## Sources

[1] scikit-learn, *Model evaluation: quantifying the quality of predictions*, https://scikit-learn.org/stable/modules/model_evaluation.html
[2] Stanford CS229, *Supervised learning notes (linear/logistic regression)*, https://cs229.stanford.edu/notes2020spring/cs229-notes1.pdf
[3] scikit-learn, *Decision trees*, https://scikit-learn.org/stable/modules/tree.html
[4] scikit-learn, *Naive Bayes*, https://scikit-learn.org/stable/modules/naive_bayes.html
[5] Stanford CS231n, *Deep Learning for Computer Vision*, https://cs231n.stanford.edu/
[6] Stanford CS229, *Support vector machines notes*, https://cs229.stanford.edu/notes2020spring/cs229-notes3.pdf