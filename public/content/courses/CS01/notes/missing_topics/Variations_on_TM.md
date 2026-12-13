# Variations on the Turing Machine

## Definition and the problem solved

A **variation on the Turing machine** is any generalization or restriction of the standard one-tape, one-head, deterministic model: more tapes or heads, an n-dimensional tape, a different alphabet, nondeterminism, or a printer. The problem they solve is *model-independence*: otherwise every result about "what is computable" would be an artefact of one formalism. The resolution: these modifications "do not result in 'stronger' or 'weaker' models. Viz. these modified machines compute no more and no less than the Turing computable functions" ([SEP, sec. 2.5](https://plato.stanford.edu/entries/turing-machine/#VariTuriMach)). MIT 18.404J uses the same conclusion to motivate the Church-Turing thesis: "All reasonable models are equivalent in power" ([MIT OCW Lecture 6](https://ocw.mit.edu/courses/18-404j-theory-of-computation-fall-2020/7405f6112c8ca7242e1edd9a021c1e63_MIT18_404f20_lec6.pdf)).

## Mechanics

**Multi-tape TM.** `k` tapes, each with its own read/write head; input on tape 1, work tapes blank. Theorem: `L` is T-recognizable iff some multi-tape TM recognizes `L`. The single-tape simulation works in four steps ([MIT OCW Lecture 6](https://ocw.mit.edu/courses/18-404j-theory-of-computation-fall-2020/7405f6112c8ca7242e1edd9a021c1e63_MIT18_404f20_lec6.pdf)):

1. Store all `k` tapes as blocks separated by `#`.
2. Mark each head position with a *dotted* copy of the symbol in that cell.
3. To simulate one step: scan for all dotted symbols; scan again to update cells per `M`'s transition function; shift blocks when a head runs past its end.
4. Accept or reject when `M` does.

*Invariant:* after step `i`, the blocks equal `M`'s tapes and the dotted cells are its head positions. Hartmanis and Stearns proved the general reduction, using multitape machines because they are "closer to actual digital computers" ([SEP sec. 2.5](https://plato.stanford.edu/entries/turing-machine/#VariTuriMach)).

**Nondeterministic TM.** The transition function becomes `δ : Q × Γ → P(Q × Γ × {L,R})`, so a computation is a tree of paths. A deterministic simulator keeps each thread's tape in its own block, copies a block on a fork, and accepts when any thread accepts. Theorem: `L` is T-recognizable iff some NTM recognizes `L` ([MIT OCW Lecture 6](https://ocw.mit.edu/courses/18-404j-theory-of-computation-fall-2020/7405f6112c8ca7242e1edd9a021c1e63_MIT18_404f20_lec6.pdf)). Nondeterminism does not change the extent of Turing-computability; it underlies the complexity class NP.

**Turing enumerator.** A deterministic TM with a printer that starts blank and prints `s1, s2, s3, ...`; its language is the set of strings printed. Theorem: `L` is T-recognizable iff `L = E(E)` for some enumerator `E`. The naive proof — run `M` on each `s_i ∈ Σ*` and print on acceptance — stalls if `M` loops. The fix is dovetailing: for `k = 1, 2, ...`, simulate `M` on `s1, ..., sk` for `k` steps each, printing each `s_i` that accepts.

**Other variants.** Shannon proved any `n`-symbol TM is simulated by a 2-symbol TM, and any `m`-state TM by a 2-state TM. Minsky showed every TM is simulated by a two-tape non-writing TM (1961). Weak and semi-weak machines build small universal machines — Watanabe's has 6 states and 5 symbols ([SEP sec. 2.5](https://plato.stanford.edu/entries/turing-machine/#VariTuriMach)).

**Beyond Turing.** Oracle machines, trial-and-error machines, infinite-time and accelerating TMs compute more, but none gives an *effective* method, so none refutes the thesis.

## Minimal worked example

A 3-tape machine `M` with tapes `aabba` (head on cell 3), `101` (head on cell 1) and `ccca` (head on the last cell) is stored as one tape:

```
a a b' b a # 1' 0 1 # c c c a'
```

where `x'` is the dotted (head-marked) copy of `x`. One step reads the three dotted cells in one sweep, applies `δ`, rewrites them in a second sweep, and shifts a block right of `#` if a head would move past its end.

## Common pitfalls

- **Power vs. efficiency.** Equivalent in *what they can compute*, not *how fast* — which is why multi-tape machines are the standard model in complexity theory.
- **Recognizer vs. decider.** Every equivalence above is for T-recognizable languages; a recognizer may still loop outside `L`.
- **Two-way infinite tape, extra heads, larger alphabet** are all harmless.
- **Oracle / accelerating machines are not counterexamples.** They are not effective procedures, so they do not touch the thesis.
- **Enumerators need dovetailing.** Without the `k`-steps-per-round schedule, one looping input freezes the enumeration.

## Sources

- Sipser, M., *18.404J Theory of Computation*, Lecture 6, MIT OpenCourseWare, Fall 2020. https://ocw.mit.edu/courses/18-404j-theory-of-computation-fall-2020/resources/tm-variants-church-turing-thesis/ and slides https://ocw.mit.edu/courses/18-404j-theory-of-computation-fall-2020/7405f6112c8ca7242e1edd9a021c1e63_MIT18_404f20_lec6.pdf
- De Mol, L., "Turing Machines", *Stanford Encyclopedia of Philosophy*, sec. 2.5. https://plato.stanford.edu/entries/turing-machine/#VariTuriMach
