# Information Retrieval and Extraction

## Problem and scope

Information retrieval (IR) ranks documents by estimated relevance to an information need, usually expressed as a query. Information extraction (IE) instead converts unstructured text into structured records: entities, relations, events, or answers. A search engine may return a page about a merger, while an IE system extracts `acquired(CompanyA, CompanyB, date)`. The two are complementary: IR supplies candidate evidence, and IE supports databases, knowledge graphs, and downstream reasoning. NLTK's information-extraction material illustrates the shift from text to entities and structured relations [NLTK Book, Ch. 7](https://www.nltk.org/book/ch07.html).

## Vector space retrieval and evaluation

The **vector space model** represents each document and query as a weighted term vector. TF-IDF combines term frequency with inverse document frequency:

```
tf(t,d) = count(t,d) / |d|
idf(t) = log(N / df(t))
w(t,d) = tf(t,d) * idf(t)
score(q,d) = (q . d) / (||q|| ||d||)
```

The numerator rewards shared terms; the denominator performs length normalization, producing **cosine similarity**. Rare terms receive high discriminative weight, while ubiquitous terms are discounted. scikit-learn's `TfidfVectorizer` implements tokenization, vocabulary construction, IDF weighting, and optional normalization in one transformer [scikit-learn TF-IDF](https://scikit-learn.org/stable/modules/generated/sklearn.feature_extraction.text.TfidfVectorizer.html).

For a retrieved set, **precision** is the fraction of retrieved documents that are relevant, and **recall** is the fraction of all relevant documents that were retrieved:

```
P = |relevant intersect retrieved| / |retrieved|
R = |relevant intersect retrieved| / |relevant|
```

Precision@k and recall@k evaluate a fixed cutoff, which matches user-facing ranking. F1 balances precision and recall, while mean average precision and nDCG also reward placing relevant items early. Retrieval metrics require relevance judgments; a clicked result is not automatically relevant.

## Extraction, question answering, and summarization

IE usually begins with sentence segmentation, tokenization, named-entity recognition, and parsing. **Relation extraction** then identifies typed links between entities, using patterns, supervised classifiers, or distant supervision from an existing knowledge base. Distant labels are noisy: not every sentence mentioning two related entities expresses the target relation. Event extraction additionally identifies triggers and arguments, and may require temporal normalization.

**Question answering (QA)** can be extractive, selecting a span from supplied context, or generative/abstractive, producing an answer from a model. Retrieval-augmented QA first retrieves passages and then reads them, reducing the context burden. Evaluation must check answer correctness against evidence, not just fluency. **Summarization** is extractive when it selects source sentences and abstractive when it generates new wording. Both require content selection, compression, and factual consistency; a high lexical-overlap score does not prove that a summary is faithful [NLTK Book, Chapter 7](https://www.nltk.org/book/ch07.html).

## Worked example

Suppose a query is `cat care` and the corpus has `N=3` documents:

```
D1: cat cat care   D2: cat dog   D3: care care care
```

Using raw term frequency for simplicity, query vector `(cat, care) = (1,1)`. D1 is `(2,1)`, D2 is `(1,0)`, and D3 is `(0,3)`. Cosine scores are `3/(sqrt(2)*sqrt(5)) = 0.949` for D1, `1/(1*sqrt(2)) = 0.707` for D2, and `3/(sqrt(2)*3) = 0.707` for D3. D1 ranks first. If only D1 and D3 are judged relevant and both are retrieved in the top three, precision is `2/3` and recall is `1.0`. A production system would use IDF weighting and a much larger sparse matrix rather than this dense toy calculation.

## Common pitfalls

Do not compare retrieval scores without fixing preprocessing, corpus, and relevance judgments. Stemming may improve recall but conflate distinct entities. For extraction, entity-boundary errors cascade into relation errors, and schemas may not transfer across domains. Extractive summaries can inherit source bias, while abstractive systems can hallucinate names, numbers, and negation. Retrieval-augmented generation still needs citation-level verification: retrieving a passage does not guarantee that the generated answer is entailed by it.

## Sources

- https://www.nltk.org/book/ch07.html
- https://scikit-learn.org/stable/modules/generated/sklearn.feature_extraction.text.TfidfVectorizer.html
- https://spacy.io/usage/linguistic-features