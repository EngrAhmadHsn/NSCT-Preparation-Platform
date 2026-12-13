# Associative Memory, SOMs, and Boltzmann Machines

## Core definitions

These models learn structure without class labels. **Associative memory** stores patterns as attractors and recalls a complete pattern from a partial or noisy cue. A **Kohonen self-organizing map (SOM)** instead learns a topology-preserving discrete map: nearby input vectors activate nearby prototype units. **Boltzmann machines** are stochastic recurrent energy-based models whose equilibrium distribution represents data; restricted Boltzmann machines (RBMs) make that learning tractable by removing within-layer connections.

A Hopfield-type memory has binary states `s_i in {-1,+1}`, symmetric weights `w_ij = w_ji`, and zero self-coupling. Its energy is `E = -1/2 sum_ij w_ij s_i s_j - sum_i b_i s_i`. Asynchronous updates `s_i <- sign(sum_j w_ij s_j + b_i)` cannot increase `E`, so the network settles at a local minimum. For Hebbian storage of patterns `xi^mu`, use `w_ij = (1/N) sum_mu xi_i^mu xi_j^mu` for `i != j`. Retrieval is pattern completion, not supervised classification ([Hopfield's formulation summarized in Hinton's RBM guide](https://www.cs.toronto.edu/~hinton/absps/guideTR.pdf)).

A **bidirectional associative memory (BAM)** stores pairs `(x,y)` with a rectangular matrix `W = sum_mu x^mu (y^mu)^T` under a bipolar encoding. Recall alternates `y = sign(W^T x)` and `x = sign(W y)`. Its energy decreases under these updates when the same `W` is used in both directions; unlike a Hopfield net, connections run between two layers rather than within one layer. BAM capacity is limited and correlated patterns interfere, so it is best viewed as a clean model of heteroassociative recall rather than a scalable database.

## SOM mechanics

A SOM has a fixed grid of units, each with prototype `m_k` in input space. For sample `x`, find the best-matching unit `c = argmin_k ||x-m_k||^2`. Update prototypes with a neighborhood that shrinks over time:

`m_k <- m_k + alpha(t) h_ck(t)(x-m_k)`, where `h_ck = exp(-||r_c-r_k||^2/(2 sigma(t)^2))`.

Early training uses a large `sigma` to organize globally; later training uses small `alpha` and `sigma` for local refinement. The result preserves neighborhoods in the sense that similar inputs map to nearby grid positions, although it does not preserve all distances. SOMs are useful for visualization, clustering, and exploratory topology, but the grid is a modeling choice and quantization error should be reported alongside any visual map.

## Energy surfaces, Boltzmann machines, and RBMs

A Boltzmann machine assigns probability `p(s) = exp(-E(s))/Z`, with `Z` summing over all states. Lower-energy configurations are more probable. Learning lowers the energy of observed configurations relative to model-generated configurations. Exact sampling and partition-function evaluation are exponential in general.

An RBM has visible units `v` and hidden units `h`, with no visible-visible or hidden-hidden edges. For binary units:

`E(v,h) = -a^T v - b^T h - v^T W h`,
`P(h_j=1|v) = sigmoid(b_j + sum_i W_ij v_i)`,
`P(v_i=1|h) = sigmoid(a_i + sum_j W_ij h_j)`.

Conditional independence given the other layer permits efficient block Gibbs sampling. Contrastive divergence approximates the gradient by a short chain: `Delta W ~ <v h^T>_data - <v h^T>_recon`. Stacking RBMs and training greedily produced deep belief networks, an important route to unsupervised pretraining before modern end-to-end training became standard ([Hinton et al., 2006](https://papers.nips.cc/paper/3048-greedy-layer-wise-training-of-deep-networks.pdf); [fast learning guide](https://www.cs.toronto.edu/~hinton/absps/fastnc.pdf)).

## Minimal example

```python
# One binary RBM, CD-1 sketch
vp = data_batch.bernoulli()                 # observed visible state
hp = torch.bernoulli(torch.sigmoid(vp @ W + b))
v1 = torch.bernoulli(torch.sigmoid(hp @ W.T + a))
h1 = torch.sigmoid(v1 @ W + b)
W += lr * ((vp.T @ hp) - (v1.T @ h1)) / batch_size
```

A SOM differs operationally: after selecting a winner, update a neighborhood of prototypes toward `x`; there is no partition function or stochastic equilibrium.

## Common pitfalls

Do not use asymmetric recurrent weights in a basic Hopfield energy proof. Too many stored patterns create spurious minima and crosstalk. In RBMs, confusing sampled hidden states with probabilities, using too few Gibbs steps, or treating reconstruction error as exact likelihood causes misleading diagnostics. A falling reconstruction loss does not prove a good generative model. For SOMs, a large final neighborhood prevents local specialization, while a rapidly shrinking one can freeze a poor topology. Energy values across different models are not directly comparable because each has its own state space and normalization.

## Sources

- https://www.cs.toronto.edu/~hinton/absps/guideTR.pdf
- https://www.cs.toronto.edu/~hinton/absps/fastnc.pdf
- https://papers.nips.cc/paper/3048-greedy-layer-wise-training-of-deep-networks.pdf
- https://link.springer.com/article/10.1007/BF00337288