# Concept Learning and Version Spaces

**Concept learning** infers a Boolean-valued function $c:X\rightarrow\{0,1\}$ from labeled examples drawn from an instance space $X$, using a hypothesis space $H$. A hypothesis $h$ is a conjunction of constraints on attributes; each constraint is a specific value, $? $ (any value), or $\varnothing$ (no value). The target concept is the classification rule to be learned, while $H$ defines the inductive bias: only concepts representable in $H$ can be learned. Mitchell's FIND-S and candidate-elimination algorithms are standard formulations of this setting, developed in the concept-learning tradition used in MIT's AI course material (MIT OCW 6.034). [1]

## General-to-specific ordering and version spaces

Hypothesis $h_j$ is **more general than or equal to** $h_k$, written $h_j\geq_g h_k$, iff every instance classified positive by $h_k$ is also classified positive by $h_j$. Thus `<?, ?, ?, ?>` is more general than `<Sunny, ?, ?, ?>`, which is more general than `<Sunny, ?, ?, Strong>`. This partial order lets learning be viewed as search through $H$.

The **version space** $VS_{H,D}$ is the subset of hypotheses consistent with every example in training set $D$:
$$VS_{H,D}=\{h\in H\mid consistent(h,D)\}.$$
It is represented compactly by two boundary sets. The **general boundary** $G$ contains the maximally general consistent hypotheses; the **specific boundary** $S$ contains the maximally specific consistent hypotheses. Every consistent hypothesis lies between some $s\in S$ and $g\in G$ in the partial order. [1]

The **candidate-elimination algorithm** initializes $S$ to the most specific hypothesis in $H$ and $G$ to the most general. For each positive example, it removes from $G$ any hypothesis that rejects it, then generalizes each inconsistent $s\in S$ minimally; for each negative example, it removes from $S$ any hypothesis covering it, then specializes each inconsistent $g\in G$ minimally. Hypotheses outside the new boundaries are discarded, and empty boundary sets imply that the target concept is not in $H$. In the ideal, noise-free, realizable case, the version space collapses toward the target concept; in practice it may remain large, and a new instance is classified by voting among consistent hypotheses. [1]

## Minimal worked example

EnjoySport attributes are `Sky, Temp, Humidity, Wind, Water, Forecast`. After the positive example `<Sunny, Warm, ?, Strong, ?, ?>`, $S$ becomes that conjunction (with `?` replacing values that vary), while $G$ remains all-`?`. A negative example `<Sunny, Warm, ?, Strong, ?, ?>` forces specialization of $G$ to minimal exclusions, e.g. `<Sunny, ?, ?, ?, ?, ?>` or `< ?, ?, ?, Strong, ?, ?>`, depending on earlier examples. A subsequent positive example `<Sunny, Warm, ?, Strong, Same, Same>` updates $S$ only on attributes where it differs, preserving the more general `?`.

## Common pitfalls

- Candidate elimination assumes **noise-free data and a target concept contained in $H$**; either violation can empty the version space. [1]
- The version-space representation can grow exponentially in the number of attributes, so it is not automatically tractable.
- `?` means "any value", not a missing value; missing and noisy observations require separate treatment.
- The general-to-specific order is a partial order, not a total ranking of hypotheses.

## Sources

[1] MIT OpenCourseWare, *6.034 Artificial Intelligence, Fall 2010* (concept learning and search), https://ocw.mit.edu/courses/6-034-artificial-intelligence-fall-2010/ ; *6.036 Introduction to Machine Learning, Fall 2020*, https://ocw.mit.edu/courses/6-036-introduction-to-machine-learning-fall-2020/