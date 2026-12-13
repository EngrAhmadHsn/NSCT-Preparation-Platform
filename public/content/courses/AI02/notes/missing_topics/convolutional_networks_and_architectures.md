# Convolutional Networks and Architectures

## Definition and problem

Convolutional neural networks (CNNs) process grid-like data by applying local detectors repeatedly across space. They address two weaknesses of fully connected image models: enormous parameter counts and no built-in preference for translation. A convolution layer combines a small kernel with local input patches, producing feature maps that respond to edges, textures, parts, and eventually objects. Strict mathematical convolution flips the kernel, while most deep-learning libraries implement cross-correlation without flipping; learned kernels make the distinction practically unimportant ([CS231n](https://cs231n.github.io/convolutional-networks/)).

## Mechanics

For a single channel, cross-correlation computes `Y(i,j) = sum_m sum_n X(i+m,j+n) K(m,n) + b`. With `C_in` input channels, each output channel has its own `K x K x C_in` kernel and sums over all channels. Parameter sharing means the same detector is applied at every location. Stride `S` moves the kernel by `S` pixels; zero padding `P` preserves borders or controls shrinkage. For square input width `N`, output width is `floor((N + 2P - K)/S) + 1`.

Stacking layers expands the receptive field: one `5 x 5` convolution sees five input pixels per axis, while two such layers see `9 x 9`, ignoring stride. Pooling summarizes a neighborhood, commonly by maximum or average. It lowers resolution and computation but discards precise location information. Modern networks often replace some pooling with strided convolutions ([Goodfellow et al., Ch. 9](https://www.deeplearningbook.org/contents/convnets.html)).

LeNet established the pattern of convolution, subsampling, and classification for digits. AlexNet scaled the idea with deeper, wider layers, ReLU units, GPUs, dropout, and data augmentation, producing the landmark ImageNet 2012 result. GoogLeNet/Inception used parallel branches with different kernel sizes and `1 x 1` bottlenecks to control cost. ResNet made very deep optimization easier with `y = F(x) + x`: a block learns a residual correction, and its identity shortcut supplies a direct gradient path ([He et al.](https://arxiv.org/abs/1512.03385)).

## Worked size and parameter comparison

Suppose a `32 x 32 x 3` image enters a layer with six `5 x 5` filters, stride 1 and no padding. Each output map is `(32 - 5)/1 + 1 = 28` pixels wide, so the output is `28 x 28 x 6`. Each filter has `5*5*3 = 150` weights plus one bias, giving `6*151 = 456` trainable parameters. The multiply-accumulate count is `28*28*6*150 = 705,600`; if bias additions are excluded, this is the main convolution cost.

A fully connected layer producing the same `4,704` outputs directly from `3,072` inputs would need `3,072*4,704 = 14,450,688` weights, plus `4,704` biases. It has over 31,000 times as many parameters and ignores spatial locality. The convolution saves parameters only because weights are shared; its activation memory can still be substantial.

## Pitfalls

Do not confuse output channels with kernel count per channel, forget the bias count, or assume pooling always helps. Padding affects both dimensions and border statistics, while aggressive stride can alias fine detail. Very deep plain networks may have higher training error than shallower ones, which residual connections address. Finally, compare models using both accuracy and compute: a small parameter count does not automatically imply low latency or memory use.

## Sources

- https://cs231n.github.io/convolutional-networks/
- https://www.deeplearningbook.org/contents/convnets.html
- https://arxiv.org/abs/1409.1556
- https://arxiv.org/abs/1512.03385