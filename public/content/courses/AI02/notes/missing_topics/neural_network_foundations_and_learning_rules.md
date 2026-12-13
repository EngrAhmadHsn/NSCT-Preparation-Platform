# Neural Network Foundations and Learning Rules

## Core idea and history

An artificial neural network maps an input vector to an output by composing simple units: each unit forms an affine score and usually applies a nonlinearity. This replaces hand-designed feature rules with parameters learned from examples. The lineage runs from McCulloch-Pitts threshold neurons (1943) and Hebb's activity-dependent synapse postulate (1949), through Rosenblatt's perceptron and Widrow-Hoff's Adaline, to multilayer networks trained by gradient-based credit assignment. A useful modern formulation is the repeated application of `f(x; W, b) = phi(Wx + b)`; depth means several learned transformations rather than one linear decision surface ([CS231n notes](https://cs231n.github.io/neural-networks-1/)).

A **shallow** network normally has one hidden layer or only a linear output stage. It can approximate broad function classes given enough units, but may require exponentially many units for highly compositional targets. A **deep** network stacks layers so later stages reuse earlier features. Depth is not automatically better: it changes optimization, data requirements, and the available hierarchy of representations.

## Perceptron, Adaline, and the delta rule

For binary labels `y in {+1,-1}`, the perceptron computes `y_hat = sign(w^T x + b)`. On a misclassified example it applies `w <- w + eta*y*x` and `b <- b + eta*y`. If the data are linearly separable, the perceptron convergence theorem guarantees a finite number of updates; it does not guarantee a maximum-margin separator and does not converge to zero training error on nonseparable data.

Adaline instead minimizes squared error on the **linear** activation, `E = 1/2 (y - (w^T x+b))^2`. Gradient descent gives the Widrow-Hoff/LMS rule:

`e = y - y_hat; w <- w + eta*e*x; b <- b + eta*e`.

For a differentiable neuron `a = phi(z)`, the generalized delta rule is `delta = -(dE/da)(da/dz)` and `Delta w_i = eta*delta*x_i`. Thus the perceptron uses a mistake-driven update, whereas LMS/delta learning supplies a smooth error signal. With sigmoid output and cross-entropy loss, the output-layer delta simplifies to `y_hat - y` (up to a sign convention).

## Hebbian and drive-reinforcement learning

Hebbian learning is local and correlation based: `Delta w_ij = eta*x_i*x_j`, often summarized as cells that fire together wire together. Pure Hebbian growth is unstable because strong weights amplify activity, which further strengthens the same weights. **Neo-Hebbian** rules add normalization, weight decay, or a modulatory signal; Oja's rule, `Delta w_i = eta*y*(x_i - y*w_i)`, stabilizes a linear component extractor. **Differential Hebbian** learning uses changes rather than raw coincidence, for example `Delta w_ij = eta*(dx_i/dt)*x_j` (or products of temporal changes), making it sensitive to predictive transitions.

Drive-reinforcement theory adds a global motivational state to local plasticity: synapses change according to local activity eligibility traces gated by reinforcement associated with drives. In engineering terms, `Delta w_ij = eta*M*e_ij`, where `e_ij` records recent pre/post-synaptic activity and `M` is a reward or drive-reduction signal. This anticipates three-factor learning rules and separates "which synapses are eligible" from "whether the outcome was good."

## Minimal example

```python
# One Adaline unit, online LMS
w = torch.zeros(d); b = torch.zeros(1)
for epoch in range(20):
    for x, y in loader:                 # x: [d], y: scalar in {0,1}
        y_hat = x @ w + b               # linear output during learning
        e = y - y_hat
        w += lr * e * x
        b += lr * e
pred = ((X @ w + b) > 0.5).float()      # threshold only at decision time
```

For XOR, a single linear unit cannot reach zero error. Add a hidden layer and train all weights with gradient descent; the hidden units create a representation in which the classes become separable ([Goodfellow, Bengio, and Courville, Ch. 6](https://www.deeplearningbook.org/contents/mlp.html)).

## Common pitfalls

Do not apply a step function inside a gradient-trained network: its derivative is zero almost everywhere. Do not judge Adaline by thresholded outputs while computing its training loss. Standardize inputs for LMS, since feature scales and correlation control a stable learning rate. Hebbian rules alone do not optimize task loss, and a converged perceptron says nothing about generalization. Finally, historical labels vary: "delta rule" may mean the linear LMS rule or its backpropagated multilayer extension, so check the activation and loss being differentiated.

## Sources

- https://cs231n.github.io/neural-networks-1/
- https://www.deeplearningbook.org/contents/mlp.html
- https://www.cs.toronto.edu/~hinton/absps/guideTR.pdf