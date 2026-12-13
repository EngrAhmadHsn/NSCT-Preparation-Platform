# Grammars, Parsing, and Semantics

## Problem and scope

Parsing recovers a sentence's structure so that a system can distinguish who did what to whom rather than merely list words. A **constituency parse** groups words into nested phrases, such as `NP -> Det N`; a **dependency parse** draws directed, usually typed, arcs between head words and dependents, such as `nsubj(runs, dog)` for a relation between a verb and its subject. Constituency trees expose phrase structure, while dependency graphs connect words directly and are often convenient for relation extraction. The NLTK parsing chapter develops these representations and shows how a parser searches them [NLTK Book, Ch. 8](https://www.nltk.org/book/ch08.html).

## Grammars and parsing mechanics

A **context-free grammar (CFG)** is a tuple `(N, Sigma, R, S)`: nonterminals, terminals, productions, and a start symbol. In Chomsky normal form, rules are `A -> B C` or `A -> a`. A **probabilistic CFG (PCFG)** attaches a probability to each production; rule probabilities for a given left-hand nonterminal sum to one, and a tree's score is the product of its rules. A deterministic grammar has one stipulated expansion for a context, whereas a stochastic grammar ranks many well-formed analyses and can represent preferences learned from a treebank. PCFGs address ambiguity but a plain PCFG assumes that expansion is independent of surrounding lexical and syntactic context.

**CKY** is a bottom-up dynamic program for CNF grammars. For a sentence of length `n`, cell `[i,j]` stores nonterminals spanning words `i` through `j`. Combine adjacent subspans `[i,k]` and `[k,j]` whenever `B` and `C` derive them and `A -> B C` exists; the invariant is that each cell contains exactly the nonterminals deriving that span. With backpointers, the best tree is recovered from `[0,n]`. Basic CKY takes `O(n^3 |R|)` time. **Earley parsing** instead maintains states of partially matched rules and handles arbitrary CFGs without CNF conversion, which is useful for hand-built grammars.

## Meaning representations

**Semantic roles** describe participants in an event: in `Mina opened the door with a key`, Mina is the agent, the door the patient/theme, and the key an instrument. PropBank-style roles use predicate-specific labels such as `ARG0` and `ARG1`; FrameNet links words to conceptual frames and frame elements [NLTK Book, Ch. 10](https://www.nltk.org/book/ch10.html). A semantic parser maps text into an executable or checkable representation, such as first-order logic:

```
Every student read a book.
forall x. (student(x) -> exists y. (book(y) & read(x,y)))
```

**Temporal representations** distinguish event time, speech time, and reference time. Reichenbach-style accounts explain why `had left` places leaving before a past reference point. Practical systems often normalize expressions such as `next Friday` into intervals on a calendar, while preserving uncertainty when the text is vague.

**Vector semantics** complements symbolic logic: words or sentences become dense vectors learned from co-occurrence or neural objectives, so cosine similarity can capture graded relatedness. Vectors support generalization but do not by themselves guarantee negation, quantification, coreference, or factual correctness.

## Minimal worked example

Consider `S -> NP VP`, `NP -> Det N`, `VP -> V NP`, `Det -> the`, `N -> dog | bone`, and `V -> chased`. For `the dog chased the bone`, CKY first creates terminal spans (`Det`, `N`, `V`), then combines `the dog` into `NP` and `the bone` into another `NP`, and finally combines `NP VP` into `S`. A dependency conversion can select `chased` as root, `dog` as its nominal subject, and `bone` as its object [spaCy linguistic features](https://spacy.io/usage/linguistic-features).

## Common pitfalls

Do not treat one fluent parse as proof of correct meaning: attachment and coordination ambiguities can produce many trees. Do not assume dependency labels are universal across annotation schemes. A grammar tested only on short newswire sentences may fail on fragments, questions, and informal text. Finally, neural parsers can be accurate without being logically faithful; probe negation, quantifier scope, long-distance dependencies, and temporal ordering separately.

## Sources

- https://www.nltk.org/book/ch08.html
- https://www.nltk.org/book/ch10.html
- https://spacy.io/usage/linguistic-features
- https://www.nltk.org/book/ch09.html