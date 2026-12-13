# Post Machine (Post's Formulation 1 / Post-Turing Machine)

## Definition and the problem it solves

A **Post machine** is Emil Post's 1936 machine model, published independently of Turing and shown to be logically equivalent to Turing machines. It is not a "weaker" or "stronger" device: it computes exactly the Turing-computable functions ([SEP, Turing Machines, sec. 1.2 and 4.4](https://plato.stanford.edu/entries/turing-machine/#PostDefi)).

Post's model solves two problems at once:

1. **An independent notion of solvability.** Turing's 1936 paper was framed around computing real numbers. Post needed a formalism for *solvability of decision problems*, so his machine has an explicit **stop** directive and a two-way infinite symbol space, whereas Turing's original a-machine has no halting state ([SEP sec. 4.4](https://plato.stanford.edu/entries/turing-machine/#Form1)).
2. **Standardisation of the Turing machine.** Post's 1947 modifications removed Turing's "spurious Turing convention" of alternating F-squares (figures) and E-squares (markers). Post's version is the ancestor of the textbook TM: one kind of symbol, two-way infinite tape, atomic print-or-move instructions, and halting by running out of defined actions. Kleene 1952 and Davis 1958 adopted it, so today's standard definitions are closer to Post's than to Turing's ([SEP sec. 1.2](https://plato.stanford.edu/entries/turing-machine/#PostDefi)).

## Mechanics

**Formulation 1 (the "worker" machine).** The symbol space is two-way infinite and divided into boxes. A worker performs five primitive acts:

- `O1` mark a box, `O2` unmark a box
- `O3` move one box left, `O4` move one box right
- `O5` determine whether the current box is marked or unmarked

The program is a finite list of directions `d1 ... dn`, each of exactly one of three forms ([SEP sec. 4.4](https://plato.stanford.edu/entries/turing-machine/#Form1)):

1. Perform one of `O1`-`O4` and go to direction `dj`.
2. Perform `O5` and, according as the box is marked or unmarked, follow `dj'` or `dj''`.
3. Stop.

Note the **atomicity invariant**: a single direction never prints *and* moves. Turing's quintuples `qi Sj Sij Mij qi,j` combine printing with moving; Post splits them into quadruples of three shapes ([SEP Table 3](https://plato.stanford.edu/entries/turing-machine/#quadruple)):

```
qi Sj Sij qi,j     (print only)
qi Sj L   qi,j     (move left only)
qi Sj R   qi,j     (move right only)
```

A Post-Turing machine halts when it reaches a state for which no action is defined — there is no designated accept/halting state in the rule set itself.

**Normal systems (the string-rewriting side).** Post's *normal system* has a finite alphabet, one initial word `W0`, and rules of the shape `gi P produces P gi'`, where `P` is an operational variable standing for any word. Application is prefix-stripping and suffix-appending. Post proved that for every canonical set `C` over `Sigma` there is a normal set `N` over `Delta ⊇ Sigma` with `C = N ∩ Sigma*` — the basis of **Post's thesis I**: every set of finite sequences generable by finite means is a normal set ([SEP sec. 4.3](https://plato.stanford.edu/entries/turing-machine/#PostProdSyst)).

## Minimal worked example

Take Turing's `T_Simple` (prints `S0 S1 S0 S1 ...` from a blank tape) in quintuple form:

```
q1 S0 S0 R q2
q1 S1 S0 R q2
q2 S0 S1 R q1
q2 S1 S1 R q1
```

Converting to Post's atomic quadruples requires an extra intermediate state per transition:

```
q1 S0 S0 q1'    ;  q1' S0 R q2
q2 S0 S1 q2'    ;  q2' S1 R q1
```

Invariant: after `2k` quadruples the tape content and head position equal those after `k` quintuples of `T_Simple`; the primed states carry no information beyond "the print has happened, now move". Hence the Post machine emits the same infinite sequence, at exactly twice the step count. The general conversion of an `n`-state, `m`-symbol quintuple machine adds at most `n*m` intermediate states.

## Common pitfalls

- **Post machine vs. Post tag system vs. Post's Correspondence Problem.** The Post-Turing machine is a *program formulation of a Turing machine*; tag/normal systems are *string-rewriting* devices; PCP is an *undecidable problem* about such rewriting. Minsky used a two-tape non-writing TM to prove the tag-system decision problem is non-Turing-computable ([SEP sec. 2.5](https://plato.stanford.edu/entries/turing-machine/#VariTuriMach)).
- Assuming Post quadruples can print and move in one step. That composite action is precisely what Post eliminated.
- Assuming a two-way infinite tape or an explicit stop directive adds power. It does not — Post's machine and Turing's are extensionally equivalent; only the encodings and simulation costs differ.
- Reading a normal system as a grammar. The rule `gi P -> P gi'` moves data from the front of the word to the back; it is not a context-free production.

## Sources

- De Mol, L., "Turing Machines", *Stanford Encyclopedia of Philosophy* (first published 2018, substantive revision 2025). https://plato.stanford.edu/entries/turing-machine/ (sections 1.2 Post's Definition, 4.3 Post Production Systems, 4.4 Formulation 1)
