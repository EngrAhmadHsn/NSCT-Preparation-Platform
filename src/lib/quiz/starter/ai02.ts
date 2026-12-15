import type { StarterItem } from './index';

export default [
  {
    id: 'starter-AI02-perceptron-update',
    stem: 'A perceptron with one input starts with weight 1 and bias 0. For input 2 the correct label is −1, but the prediction is +1. After one perceptron mistake update with learning rate 0.25, what are the weight and bias?',
    answer: 'Weight 0.5, bias −0.25',
    distractors: ['Weight 1.5, bias +0.25', 'Weight 0.5, bias 0', 'Weight 0, bias −0.5'],
    explanation: 'The weight change is learning rate × label × input = 0.25 × (−1) × 2 = −0.5. The bias change has no input factor: 0.25 × (−1) = −0.25. The rule uses the label, not the difference between the two class labels.',
    starterNote: { title: 'Neural Network Foundations and Learning Rules', heading: 'Perceptron, Adaline, and the delta rule', sourceRef: 'missing_topics/neural_network_foundations_and_learning_rules.md' },
  },
  {
    id: 'starter-AI02-network-selection',
    stem: 'A team trains four network widths on the same training split. It has a validation split and a separate test split. Which protocol keeps the reported test score independent of the choice of width?',
    answer: 'Choose the width on validation data, freeze the choice, then evaluate it on the test split.',
    distractors: [
      'Choose the width with the highest test score and report that score.',
      'Choose the width by averaging validation and test scores, then report its test score.',
      'Choose the width on validation data, but switch widths if another scores higher on the test split.',
    ],
    explanation: 'Width is a hyperparameter. Validation data can guide that choice, but the test data must not. If a test result can change which model is reported, that split is doing selection work rather than providing a final held-out evaluation.',
    starterNote: { title: 'Backpropagation and Feedforward Networks', heading: 'Data splits, generalization, and pitfalls', sourceRef: 'missing_topics/backpropagation_and_feedforward_networks.md' },
  },
  {
    id: 'starter-AI02-convolution-parameters',
    stem: 'A convolutional layer has four output filters. Each spans a 3 × 3 patch across both input channels, shares weights across spatial positions, and has one bias. How many trainable parameters are in the layer?',
    answer: '76',
    distractors: ['72', '40', '73'],
    explanation: 'Each filter has 3 × 3 × 2 = 18 weights and one bias. Four filters therefore have 4 × 19 = 76 parameters. Reusing each filter at many positions costs computation but does not add weights.',
    starterNote: { title: 'Convolutional Networks and Architectures', heading: 'Worked size and parameter comparison', sourceRef: 'missing_topics/convolutional_networks_and_architectures.md' },
  },
  {
    id: 'starter-AI02-lstm-retention',
    stem: 'An LSTM should carry its previous cell value through one time step with almost no change, regardless of the candidate update. Which pair of gate values does that?',
    answer: 'Forget gate near 1; input gate near 0',
    distractors: ['Forget gate near 0; input gate near 1', 'Forget gate near 1; input gate near 1', 'Forget gate near 0; input gate near 0'],
    explanation: 'The forget gate multiplies the old cell value, so a value near 1 retains it. The input gate multiplies the candidate, so a value near 0 prevents a new write. The output gate controls how much of the cell is exposed, not what is stored.',
    starterNote: { title: 'Recurrent Networks and Sequence Learning', heading: 'LSTM and GRU', sourceRef: 'missing_topics/recurrent_networks_and_sequence_learning.md' },
  },
  {
    id: 'starter-AI02-inverted-dropout',
    stem: 'A layer uses inverted dropout with drop probability 0.25. An activation is 6 before dropout during training. If it survives the mask, what value does the next layer receive?',
    answer: '8',
    distractors: ['6', '4.5', '24'],
    explanation: 'An activation survives with probability 0.75. Scaling the survivor to 6 / 0.75 = 8 preserves the expected value: 0.75 × 8 + 0.25 × 0 = 6. In ordinary inference the mask and this training-time scaling are disabled.',
    starterNote: { title: 'Deep Learning Practice, Regularization, and Generative Models', heading: 'Regularization and normalization', sourceRef: 'missing_topics/deep_learning_practice_regularization_and_generative_models.md' },
  },
  {
    id: 'starter-AI02-rbm-sampling',
    stem: 'In a binary restricted Boltzmann machine, a sampler holds the entire visible vector fixed. What property lets it draw the hidden states in parallel in this step?',
    answer: 'The hidden units are conditionally independent given the visible vector.',
    distractors: [
      'Every hidden configuration has the same probability given any visible vector.',
      'Each hidden unit is a deterministic copy of a single visible unit.',
      'Every hidden unit must have the same bias and incoming weights.',
    ],
    explanation: 'There are no hidden-to-hidden edges in an RBM. Once the visible values are fixed, each hidden unit has its own activation probability and can be sampled without first drawing the other hidden units. Their probabilities need not be equal.',
    starterNote: { title: 'Associative Memory, SOMs, and Boltzmann Machines', heading: 'Energy surfaces, Boltzmann machines, and RBMs', sourceRef: 'missing_topics/associative_memory_som_and_boltzmann_machines.md' },
  },
] satisfies StarterItem<'AI02'>[];
