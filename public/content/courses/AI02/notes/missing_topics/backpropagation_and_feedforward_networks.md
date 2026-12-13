# Backpropagation and Feedforward Networks

## Definition and problem

A multilayer perceptron (MLP), or feedforward network, maps an input to an output through ordered layers without cycles. Each layer applies an affine transform followed by a nonlinear activation. For layer `l`,

`z^[l] = W^[l] a^[l-1] + b^[l]`, `a^[l] = f(z^[l])`, with `a^[0] = x`.

Nonlinearities such as ReLU or sigmoid let stacked layers represent functions that a single linear map cannot. Training means choosing all weights and biases to minimize a loss `L`, for example mean squared error or cross-entropy. Backpropagation is an efficient application of the chain rule: it reuses intermediate derivatives instead of differentiating every parameter independently ([Goodfellow, Bengio, and Courville, Ch. 6](https://www.deeplearningbook.org/contents/mlp.html)).

## Mechanics

For one example, first perform a forward pass and cache every `z` and `a`. Define the output error signal `delta^[L] = grad_a L odot f'(z^[L])` when the loss is expressed in terms of activations. For each earlier layer,

`delta^[l] = (W^[l+1])^T delta^[l+1] odot f'(z^[l])`.

The local parameter gradients are `grad_W L = delta^[l] (a^[l-1])^T` and `grad_b L = delta^[l]`. With sigmoid output and cross-entropy, or softmax output and its matching loss, the output delta simplifies to `a^[L] - y`; this avoids an unnecessary derivative and is usually more stable.

For a mini-batch `B`, average the per-example gradients and update

`theta <- theta - eta * (1/|B|) sum_{n in B} grad_theta L_n`.

Here `eta` is the learning rate. Full-batch descent is deterministic but costly; stochastic descent uses one example and is noisy; mini-batches balance hardware efficiency and gradient quality. Repeated passes over the training set are epochs ([CS231n notes](https://cs231n.github.io/neural-networks-1/)).

## Worked scalar backpropagation

Consider `h = sigmoid(w1 x)` and `yhat = w2 h`, with `x = 1`, target `y = 0`, `w1 = 0.5`, `w2 = 1`, and `L = 0.5 (yhat-y)^2`. The forward pass gives `h = 0.622459` and `yhat = 0.622459`. Thus `dL/dyhat = 0.622459` and `dL/dw2 = 0.622459 * 0.622459 = 0.387463`.

The hidden delta is `w2 * dL/dyhat * h(1-h) = 0.146294`, so `dL/dw1 = 0.146294 * x = 0.146294`. With learning rate `0.1`, one update produces `w2 = 0.961254` and `w1 = 0.485371`. A second forward pass has a smaller prediction and loss. Real implementations vectorize these operations and use automatic differentiation, but the values and ordering are the same.

## Data splits, generalization, and pitfalls

Fit parameters on the training set, select architecture and hyperparameters on the validation set, and evaluate the untouched test set once. A large train-validation gap suggests overfitting; poor performance on both suggests underfitting or optimization failure. Useful controls include more data, weight decay, early stopping, smaller models, and dropout. Standardization and sensible initialization also improve conditioning ([CS231n optimization notes](https://cs231n.github.io/neural-networks-2/)).

Common errors are leaking test data into preprocessing or model selection, forgetting to average mini-batch gradients, using sigmoid derivatives with an already-combined stable loss, and choosing a learning rate that causes divergence. Always compare against a simple baseline, monitor both losses and task metrics, shuffle training batches, and check gradients on a tiny example before scaling.

## Sources

- https://www.deeplearningbook.org/contents/mlp.html
- https://cs231n.github.io/neural-networks-1/
- https://cs231n.github.io/neural-networks-2/