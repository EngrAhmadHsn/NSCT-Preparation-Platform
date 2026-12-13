# Language Modeling and Sequence Models

## Problem and scope

A language model assigns a probability to a token sequence, supporting autocomplete, speech recognition, spelling correction, and generation. The chain rule gives the exact factorization `P(w1..wn) = product_i P(wi | w1..w(i-1))`. N-gram models approximate this history by the previous `n-1` tokens, making the Markov assumption. A bigram model therefore uses `P(wi | w(i-1))`, estimated from corpus counts. Sequence labelling generalizes this idea: given words, infer a hidden tag sequence such as POS tags, chunks, or named-entity labels. NLTK's language-modeling material demonstrates count-based n-grams, conditional frequency distributions, and their sparse-data behavior [NLTK Book, Ch. 2](https://www.nltk.org/book/ch02.html).

## Mechanics: smoothing and evaluation

The maximum-likelihood bigram estimate is `C(uv)/C(u)`. It assigns zero to an unseen event, making an entire test sentence impossible. **Add-k smoothing** reserves mass by adding `k` to every count:

```
P_add-k(v | u) = (C(uv) + k) / (C(u) + k|V|)
```

Add-one smoothing is easy but often moves too much probability to unseen events, especially with a large vocabulary. Backoff and interpolation instead combine orders: if a trigram count is unreliable, use bigram or unigram evidence. **Kneser-Ney** improves the lower-order distribution by measuring continuation diversity: a word that appears in many contexts is a better backoff estimate than a merely frequent word in one fixed phrase. Modified Kneser-Ney with discounting and interpolation is a strong classical baseline; empirical comparisons show why smoothing choice matters [Goodman, ACL Anthology](https://aclanthology.org/W02-1013/).

**Perplexity** evaluates a model on held-out text. For tokens `w1..N`, with logs base 2:

```
PP = 2^[-(1/N) sum_i log2 P(wi | history)]
```

It is the inverse geometric mean token probability: lower is better, but values are comparable only with the same vocabulary, tokenization, and test set.

## Hidden Markov models and Viterbi

An HMM for POS tagging has hidden tags `t_i` and observed words `w_i`. It assumes `P(t_i | t_(i-1))` depends only on the previous tag and `P(w_i | t_i)` only on the current tag. Training estimates transition and emission counts from tagged data. At inference, exhaustive search over tag sequences is exponential; **Viterbi** dynamic programming keeps the best path to each state at each position:

```
delta_t(j) = max_i [delta_(t-1)(i) * A[i,j]] * B[j](w_t)
psi_t(j) = argmax_i [delta_(t-1)(i) * A[i,j]]
```

Store backpointers in `psi`, then follow them from the best final state. Logs turn products into sums and prevent underflow; smoothing remains necessary for unseen word-tag emissions.

## Minimal worked example

Suppose a corpus has `C(the cat) = 2`, `C(the) = 5`, and `|V| = 10`. With add-one smoothing:

```
P(cat | the) = (2 + 1) / (5 + 10) = 0.20
P(dog | the) = (0 + 1) / (5 + 10) = 0.067
```

Without smoothing, `P(dog | the)` is zero, and one unseen bigram gives a test sentence zero probability and infinite perplexity. To tag `the cat`, Viterbi would score each candidate tag pair using the transition into that pair and each word's emission probability, retain the best predecessor for each current tag, and backtrack the highest-scoring sequence. NLTK's tagging chapter shows how these statistical components fit into a complete tagger [NLTK Book, Ch. 5](https://www.nltk.org/book/ch05.html).

## Common pitfalls

Do not tune smoothing on the test set; use training, development, and test partitions. Do not compare perplexities across different vocabularies or preprocessing. Unknown-word handling and sentence-boundary symbols materially change results. Finally, HMM independence assumptions make emissions context-insensitive, so discriminative or neural sequence models often perform better, though Viterbi remains useful whenever a model has chain-structured scores.

## Sources

- https://www.nltk.org/book/ch02.html
- https://www.nltk.org/book/ch05.html
- https://aclanthology.org/W02-1013/
- https://www.nltk.org/book/ch08.html