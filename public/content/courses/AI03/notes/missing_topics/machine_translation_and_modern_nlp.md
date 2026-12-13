# Machine Translation and Modern NLP

## Problem and scope

Machine translation (MT) maps a source sentence to a target sentence while preserving meaning. Classical **statistical MT (SMT)** decomposed this task into separately estimated components: a translation model scored phrase or word correspondences, a target language model scored fluency, and a decoder searched for the highest-scoring output. Phrase-based systems extracted phrase tables from word-aligned parallel corpora, then combined them with reordering models and log-linear weights. The approach was interpretable and data-efficient for its time, but pipelines accumulated alignment and reordering errors, and sparse phrases generalized poorly.

**Neural MT (NMT)** learns an encoder-decoder network end to end. The encoder maps source tokens into contextual states; the decoder generates target tokens autoregressively. Corpus-based methods remain essential: parallel sentences teach translation, monolingual target text improves fluency, and back-translation can turn target monolingual data into synthetic source-side training examples. NMT usually produces more fluent output and shares statistical strength across phrases, but needs substantial data and compute [Bahdanau et al., attention NMT](https://arxiv.org/abs/1409.0473).

## Attention, transformers, and subwords

An early fixed-vector encoder-decoder had to compress the whole source sentence into one vector. **Attention** lets each decoder step compute a weighted combination of all encoder states. Conceptually, scores compare the current decoder state with each source state, softmax converts scores into weights, and the weighted sum supplies source context. This creates a soft alignment and shortens gradient paths to relevant source words.

The **Transformer** replaces recurrence with self-attention and feed-forward layers. In scaled dot-product attention:

```
Attention(Q,K,V) = softmax(QK^T / sqrt(d_k)) V
```

Queries, keys, and values are learned projections; the scale prevents large dot products from saturating softmax. Multi-head attention learns several relation patterns in parallel, while positional information supplies order. Encoder self-attention builds source context, decoder self-attention is causally masked so a position cannot inspect future target tokens, and cross-attention reads the encoder. Residual connections and normalization stabilize deep training [Vaswani et al.](https://arxiv.org/abs/1706.03762).

**Subword tokenization** addresses open vocabularies and rare words. Byte-pair encoding (BPE) starts with characters and repeatedly merges frequent symbol pairs, producing a compact vocabulary; a word can then be copied, translated through known pieces, or represented compositionally. BPE-based NMT demonstrated that subword units are effective for rare-word translation, but segmentation is a modeling choice and can behave unevenly across languages [Sennrich et al.](https://arxiv.org/abs/1508.07909).

## Evaluation and a minimal example

**BLEU** compares n-grams in a candidate translation with one or more references. It uses clipped n-gram precision, a brevity penalty for overly short candidates, and typically a geometric mean over n-gram orders:

```
BP = 1 if c > r, otherwise exp(1 - r/c)
BLEU = BP * exp(sum_n w_n log p_n)
```

For the reference `the cat sat` and candidate `the cat sat`, all precisions are 1 and `c=r`, so BLEU is 1. Candidate `the cat` can have perfect unigram and bigram precision, but the brevity penalty reduces its score. Corpus BLEU is more stable than sentence BLEU. References are incomplete, however: a valid paraphrase may score poorly, and BLEU does not directly establish factual adequacy [Papineni et al., ACL Anthology](https://aclanthology.org/P02-1040/).

## Limits and common pitfalls

Do not treat a fluent translation as necessarily faithful: NMT can omit content, invent entities, mishandle negation, or copy a plausible but wrong term. Low-resource languages, domain shift, idioms, long documents, and discourse-level pronoun consistency remain difficult. Training data may encode social bias, and private or copyrighted corpora require governance. Evaluate with human adequacy/fluency judgments and task-specific checks alongside BLEU, using consistent tokenization and multiple references where possible; neural embedding similarity or learned metrics can complement but not automatically replace human evaluation. Finally, decoder search matters: greedy decoding is cheap but can miss a higher-probability sequence, while beam search improves likelihood without guaranteeing better meaning [Hugging Face translation task](https://huggingface.co/docs/transformers/tasks/translation).

## Sources

- https://arxiv.org/abs/1409.0473
- https://arxiv.org/abs/1706.03762
- https://arxiv.org/abs/1508.07909
- https://aclanthology.org/P02-1040/
- https://huggingface.co/docs/transformers/tasks/translation