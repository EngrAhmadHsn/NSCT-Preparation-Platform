# Recurrent Networks and Sequence Learning

## Definition and problem

A recurrent neural network (RNN) models ordered data by carrying a hidden state from one time step to the next. Unlike a feedforward network with a fixed input size, it can process variable-length sequences and reuse the same parameters at every step. Typical uses include language modeling, speech recognition, sequence labeling, and forecasting. The basic recurrence is

`h_t = phi(W_xh x_t + W_hh h_{t-1} + b_h)`, `yhat_t = W_hy h_t + b_y`.

The state `h_t` is a lossy summary of previous inputs, not a guaranteed exact memory. Training minimizes a sequence loss, often a sum or average of per-step losses ([Goodfellow et al., Ch. 10](https://www.deeplearningbook.org/contents/rnn.html)).

## Backpropagation through time and unstable gradients

Backpropagation through time (BPTT) unrolls the recurrence for a fixed number of steps, treats each step as another layer sharing weights, runs ordinary backpropagation, and sums the resulting weight gradients. For a long dependency, the gradient contains products of recurrent Jacobian matrices:

`dh_t/dh_k = product_{j=k+1..t} diag(phi'(z_j)) W_hh^T`.

Repeated multiplication can shrink gradients toward zero or amplify them without bound. Vanishing gradients make distant context hard to learn; exploding gradients cause unstable updates. A standard remedy is gradient clipping: if the global norm `||g||` exceeds threshold `c`, replace `g` by `g * c/||g||`. This preserves direction while limiting step size. Truncated BPTT limits unroll length and memory, but also limits the credit-assignment horizon.

## LSTM and GRU

Long short-term memory (LSTM) adds a cell state and multiplicative gates. A common form is `f_t = sigmoid(W_f [h_{t-1},x_t] + b_f)`, `i_t = sigmoid(...)`, `o_t = sigmoid(...)`, and `c~_t = tanh(...)`. It updates `c_t = f_t odot c_{t-1} + i_t odot c~_t` and `h_t = o_t odot tanh(c_t)`. The forget gate controls retention, the input gate controls writes, and the output gate controls exposure. Additive cell updates create a much better-conditioned path for long-range information ([Olah](https://colah.github.io/posts/2015-08-Understanding-LSTMs/)).

A gated recurrent unit (GRU) uses update and reset gates with fewer states. Its candidate is `h~_t = tanh(W_x x_t + W_h (r_t odot h_{t-1}) + b)`, and `h_t = (1-z_t) odot h_{t-1} + z_t odot h~_t`. GRUs often train efficiently, while neither architecture universally dominates; validation on the target sequence task is necessary.

## Small sequence example

Let `h_t = tanh(x_t + 0.5 h_{t-1})`, `h_0 = 0`, and the binary input sequence be `1, 0, 1`. Then `h_1 = tanh(1) = 0.7616`. At the zero input, `h_2 = tanh(0.3808) = 0.3635`, so the earlier event remains but decays. Finally, `h_3 = tanh(1 + 0.5*0.3635) = tanh(1.18175)`, approximately `0.8273`. A many-to-one classifier could map `h_3` to a sequence label; a language model instead predicts a distribution after every prefix. This example also shows the limitation of simple recurrence: old information is repeatedly transformed rather than stored in a protected cell.

## Pitfalls

Use packed or masked losses so padding tokens do not affect training. Preserve state only when consecutive chunks truly belong together; otherwise reset between sequences. Teacher forcing can speed training but creates exposure bias at inference. Check sequence lengths, gradient norms, clipping frequency, and baselines such as shuffled labels. For long contexts, compare gated RNNs with temporal convolutions or attention rather than assuming recurrence is sufficient.

## Sources

- https://www.deeplearningbook.org/contents/rnn.html
- https://colah.github.io/posts/2015-08-Understanding-LSTMs/