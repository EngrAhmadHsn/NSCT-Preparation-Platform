# Encoding of Turing Machines (Standard Description and Description Number)

## Definition and the problem solved

**Encoding** writes an arbitrary mathematical object — a polynomial, a graph, an automaton, a Turing machine — as a string over a fixed alphabet. MIT 18.404J introduces the notation directly: if `O` is an object, `<O>` is its encoding as a string; if `O1, O2, ..., Ok` is a list of objects, `<O1, O2, ..., Ok>` is their joint encoding in a single string ([MIT OCW Lecture 6](https://ocw.mit.edu/courses/18-404j-theory-of-computation-fall-2020/7405f6112c8ca7242e1edd9a021c1e63_MIT18_404f20_lec6.pdf)).

The problem this solves is that a Turing machine must be able to take *another Turing machine* as input. Without an encoding, "is `M` a decider?" is not a well-formed question about strings; with one, `<M, w>` is an ordinary input, the machine set becomes countable and enumerable as `T1, T2, T3, ...`, and diagonalization / the halting problem become expressible. Turing needed exactly this in order to build the universal machine: he required a notation making the *program* (quintuples) and the *behaviour* (successive complete configurations) of a machine interchangeable, so both can live on the same tape and be manipulated by the same machine ([SEP, sec. 2.3.1](https://plato.stanford.edu/entries/turing-machine/#InteProgBehaNota)).

## Mechanics

1. **Serialise the components.** Write out the state set, the tape alphabet, the start state, and the transition function as a table of quintuples `qi Sj Sij Mij qi,j`.
2. **Delimit.** Separate quintuples with a reserved symbol so the string is uniquely decodable.
3. **Map to a small alphabet.** Turing replaced each state `qi` by `D` followed by `i` copies of `A` (`q3` becomes `DAAA`) and each symbol `Sj` by `D` followed by `j` copies of `C` (`S1` becomes `DC`). Every quintuple then becomes letters over `{A, C, D, R, L, N, ;}` — the **Standard Description (S.D.)**.
4. **Map to a number.** Replace `A→1, C→2, D→3, L→4, R→5, N→6, ;→7`. The result is the **Description Number (D.N.)**. This is Turing's version of Gödel numbering, and the key property is: "every machine `Tn` has a unique D.N.; a D.N. represents one and one machine only" ([SEP, sec. 2.3.1](https://plato.stanford.edu/entries/turing-machine/#InteProgBehaNota)).

*Invariants.* The encoding is **injective** (distinct machines get distinct strings) and **effectively decodable** (a machine can parse `<M>` back into states, symbols and transitions). Its length is linear in the number of transitions times the sum of the state and symbol indices, so the encoding of a machine with `t` transitions over `n` states and `m` symbols is `O(t(n+m))` symbols.

*Consequence.* Complete configurations are written with the same letters, so Turing's universal machine `U` splits its tape into region `A` (the S.D. of `Tn`) and region `B` (successive complete configurations), separated by `::`. `U` repeatedly compares the rightmost configuration in `B` against the quintuples in `A`, marks the matching quintuple, and copies the next configuration into `B` ([SEP, sec. 2.3](https://plato.stanford.edu/entries/turing-machine/#TuriUnivMach)).

## Minimal worked example

Turing's `T_Simple` prints `S0 S1 S0 S1 ...` from a blank tape and has quintuples:

```
q1 S0 S0 R q2      q1 S1 S0 R q2
q2 S0 S1 R q1      q2 S1 S1 R q1
```

Applying the substitutions (`q1`→`DA`, `q2`→`DAA`, `S0`→`D`, `S1`→`DC`, `R`→`R`, quintuple separator `;`) gives the S.D.:

```
;DADDRDAA;DADCDRDAA;DAADDCRDA;DAADCDCRDA
```

Applying the digit map gives the D.N.:

```
7313353117313135311731133153173113131531
```

The first few complete configurations, using `:` as a separator, are `:DAD: :DDAAD: :DDCDAD: :DDCDDAAD: :DDCDDCDAD:` — the same alphabet, which is exactly why one machine can read both.

## Common pitfalls

- **Not every string is a valid encoding.** A syntactic check must reject malformed inputs, otherwise the enumeration `T1, T2, ...` and every diagonal argument break.
- **Ambiguous encodings are fatal.** Without delimiters the mapping is not injective and `<M>` no longer identifies `M`.
- **`<M>` is not `L(M)`.** The encoding is a string; the language is a set of strings. Confusing them makes undecidability statements meaningless.
- **The encoding is not canonical.** Turing's letter scheme, Sipser's binary scheme and Shannon's reduction to two symbols are different encodings of the same machine; results must be stated as "there exists an encoding" or, better, "under any reasonable encoding".
- **High-level descriptions are not encodings.** Writing `M = "On input w: ... [English description of the algorithm]"` is a convenient shorthand that "we could convert into states, transition function, etc." ([MIT OCW Lecture 6](https://ocw.mit.edu/courses/18-404j-theory-of-computation-fall-2020/7405f6112c8ca7242e1edd9a021c1e63_MIT18_404f20_lec6.pdf)) — the exam still expects the mechanical conversion.

## Sources

- Sipser, M., *18.404J Theory of Computation*, Lecture 6, slide "Notation for encodings and TMs", MIT OpenCourseWare, Fall 2020. https://ocw.mit.edu/courses/18-404j-theory-of-computation-fall-2020/7405f6112c8ca7242e1edd9a021c1e63_MIT18_404f20_lec6.pdf
- De Mol, L., "Turing Machines", *Stanford Encyclopedia of Philosophy* (rev. 2025), sec. 2.3 "Turing's Universal Machine" and sec. 2.3.1 "Interchangeability of program and behavior: a notation". https://plato.stanford.edu/entries/turing-machine/#InteProgBehaNota
