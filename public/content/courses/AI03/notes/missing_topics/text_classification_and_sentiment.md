# Text Classification and Sentiment

## Problem and scope

Text classification maps a document or sentence to one of a fixed set of labels. Spam detection, topic routing, intent recognition, and sentiment analysis all share this formulation. **Sentiment analysis** often predicts positive/negative polarity, a star rating, or aspect-specific opinion, but document-level polarity is not enough when a review praises a camera while criticizing its battery. The engineering problem is to learn a decision function from labeled examples that generalizes to new authors and domains [NLTK Book, Ch. 6](https://www.nltk.org/book/ch06.html).

## Mechanics: features and classifiers

The **bag-of-words (BoW)** representation discards order and encodes token counts or presence. With vocabulary `V`, document `d` becomes a vector in `R^|V|`; a sparse matrix stores only nonzero entries. Binary presence can work well for sentiment, while counts suit topics. N-grams such as `not good` restore limited local order. TF-IDF downweights terms frequent across the corpus and is often preferable for linear topic classifiers, although raw counts are common with multinomial naive Bayes [scikit-learn text features](https://scikit-learn.org/stable/modules/feature_extraction.html).

**Multinomial naive Bayes** applies Bayes' rule and assumes feature occurrences are conditionally independent given class `c`:

```
P(c | d) proportional to P(c) * product_t P(t | c)^(count(t,d))
P(t | c) = (count(t,c) + alpha) / (total tokens in c + alpha|V|)
```

The independence assumption is false for language, yet NB is fast, needs little tuning, and is a useful baseline. Add-alpha smoothing prevents a single unseen word from zeroing a class. Implementations sum log probabilities to avoid underflow [scikit-learn naive Bayes](https://scikit-learn.org/stable/modules/naive_bayes.html).

**Logistic regression** is a discriminative linear model. For binary classification, `P(y=1|x) = sigmoid(w^T x + b)`, with `sigmoid(z) = 1/(1+e^-z)`. Training minimizes regularized log loss; the weights show which features push toward each class. Unlike NB, correlated features need not be modeled as independent, but regularization and feature scaling can matter, especially with sparse high-dimensional text [scikit-learn linear models](https://scikit-learn.org/stable/modules/linear_model.html).

For a test set, let TP, FP, TN, and FN denote the confusion-matrix counts:

```
accuracy = (TP + TN) / (TP + TN + FP + FN)
precision = TP / (TP + FP)
recall = TP / (TP + FN)
F1 = 2PR / (P + R)
```

Accuracy is misleading under class imbalance. Macro-F1 weights classes equally; micro-F1 pools decisions and can be dominated by frequent classes.

## Minimal worked example

A tiny NB model has class priors `P(pos)=P(neg)=0.5`. For a document containing `good` twice and `bad` once, suppose smoothed likelihoods are `P(good|pos)=0.10`, `P(bad|pos)=0.01`, `P(good|neg)=0.02`, and `P(bad|neg)=0.08`:

```
score(pos) = 0.5 * 0.10^2 * 0.01 = 0.00005
score(neg) = 0.5 * 0.02^2 * 0.08 = 0.000016
```

The model predicts positive. In practice, compute these as log scores. If a separate sentiment test set gives `TP=40, FP=10, FN=20`, then `P=0.80`, `R=0.67`, and `F1=0.73`; accuracy alone would not reveal the missed positive examples.

## Train/test discipline and pitfalls

Split before fitting vocabulary, IDF values, feature selection, or hyperparameters; use a development set or cross-validation for tuning and touch the test set once. Keep duplicate documents and near-duplicates from crossing splits, and consider whether a random split is realistic when deployment involves new time periods or domains. Report a majority baseline and per-class results. Common failures include leakage from label-bearing metadata, negation being lost by unigram features, sarcasm and domain shift, and comparing models with different preprocessing or test sets. Evaluate calibration separately if probabilities drive decisions; a high F1 does not imply reliable confidence [scikit-learn model evaluation](https://scikit-learn.org/stable/modules/model_evaluation.html).

## Sources

- https://www.nltk.org/book/ch06.html
- https://scikit-learn.org/stable/modules/feature_extraction.html
- https://scikit-learn.org/stable/modules/naive_bayes.html
- https://scikit-learn.org/stable/modules/linear_model.html
- https://scikit-learn.org/stable/modules/model_evaluation.html