# NLP Foundations and Text Processing

## Problem and scope

Natural language processing (NLP) converts human language into representations that support search, classification, translation, question answering, and dialogue. Its central difficulty is that meaning depends on context, while text arrives as a variable-length sequence of ambiguous symbols. A typical pipeline therefore moves from raw characters to tokens, normalized word forms, morphological features, and part-of-speech (POS) tags before attempting syntax or meaning. Historically, NLP progressed from hand-written symbolic rules to statistical corpus methods and then neural representation learning; modern systems still rely on the same basic text-processing decisions because tokenization and normalization errors propagate to every later stage. The NLTK book introduces this pipeline through corpus access, tokenization, tagging, and classification tasks [NLTK Book, Ch. 1](https://www.nltk.org/book/ch01.html).

## Mechanics

**Tokenization** splits text into words, punctuation, or subword units. Whitespace splitting is inadequate for English contractions and punctuation (`"don't"` may become `do` + `n't`), and it fails for languages without spaces. Sentence segmentation must also handle abbreviations such as `Dr.` and decimal numbers.

**Normalization** maps text into a more consistent form: Unicode normalization, case folding, and removal or standardization of punctuation. Stemming crudely removes affixes (`studies` to `studi`), whereas lemmatization uses vocabulary and morphology to return a dictionary form (`studies` to `study`). Lowercasing can help a small sentiment classifier but can destroy useful distinctions such as `US` versus `us`; normalization must match the task [NLTK Book, Ch. 3](https://www.nltk.org/book/ch03.html).

**Morphology** studies word structure. A morpheme is a minimal meaningful unit: `unhappiness` contains `un-`, `happy`, and `-ness`. English POS tagging assigns categories such as noun, verb, determiner, and adjective. Tags may be learned from annotated corpora using contextual features, or induced with hidden-state sequence models when no tags are available.

**Minimum edit distance** measures the least-cost transformation of one string into another using insertion, deletion, and substitution. With unit costs, define `D[i,j]` as the distance between the first `i` characters of source `a` and first `j` characters of target `b`:

```
D[0,j] = j; D[i,0] = i
D[i,j] = min(D[i-1,j] + 1,
            D[i,j-1] + 1,
            D[i-1,j-1] + cost)
cost = 0 if a[i] == b[j], otherwise 1
```

The recurrence is the invariant: every optimal alignment ends in exactly one of those three operations. Backpointers recover the alignment. The algorithm takes `O(|a||b|)` time and space, reducible to linear space when only the distance is needed.

## Worked example

Transform `kitten` into `sitting`. One optimal sequence is:

```
kitten -> sitten  (substitute k/s)
sitten -> sittin  (substitute e/i)
sittin -> sitting (insert g)
```

The distance is 3. For example, the final cell compares deleting `n` from the source, inserting the final `g`, and aligning `n` with `g` at substitution cost 1. Weighted edit distance can instead make substitutions depend on keyboard or phonetic similarity, and the same dynamic program supports spelling correction and alignment.

## Common pitfalls

Do not evaluate a tokenizer only on clean newswire: social media, code, URLs, emoji, and multilingual text expose different failures. Do not remove stop words or punctuation automatically; negation and emoticons can carry sentiment. Avoid fitting vocabulary or normalization statistics on test data. Finally, a tagger's high token accuracy can hide poor performance on rare words and ambiguous tokens, so inspect per-tag errors and out-of-vocabulary behavior [NLTK Book, Ch. 5](https://www.nltk.org/book/ch05.html).

## Sources

- https://www.nltk.org/book/ch01.html
- https://www.nltk.org/book/ch03.html
- https://www.nltk.org/book/ch05.html
- https://stanfordnlp.github.io/CoreNLP/