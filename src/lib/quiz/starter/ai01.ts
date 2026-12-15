import type { StarterItem } from './index';

export default [
  {
    id: 'starter-AI01-version-space',
    stem: 'A sorter accepts a parcel exactly when its rule is true. The candidate rules are “blue”, “square”, and “blue AND square”. The sorter accepts a blue square and rejects a red square. Which list is the entire remaining version space?',
    answer: '“blue” and “blue AND square”',
    distractors: ['“blue” alone', '“blue AND square” alone', '“blue”, “square”, and “blue AND square”'],
    explanation: 'All three rules accept the blue square. The red square rules out “square”, since that rule would accept it too. The other two rules agree with both observations; a blue non-square parcel would distinguish them.',
    starterNote: { title: 'Concept Learning and Version Spaces', heading: 'General-to-specific ordering and version spaces', sourceRef: 'missing_topics/concept_learning_and_version_spaces.md' },
  },
  {
    id: 'starter-AI01-crack-recall',
    stem: 'Of the 30 cracked tiles in a test batch, an inspection model flags 24. It also flags 8 intact tiles. What is its recall for cracked tiles?',
    answer: '80%',
    distractors: ['75%', '20%', '25%'],
    explanation: 'Recall asks what fraction of the actual cracks were found: 24 / (24 + 6) = 80%. Dividing by the 32 flagged tiles instead gives precision (75%).',
    starterNote: { title: 'Supervised Learning Models', heading: 'Accuracy, noise, overfitting, and pruning', sourceRef: 'missing_topics/supervised_learning_models.md' },
  },
  {
    id: 'starter-AI01-centroid-update',
    stem: 'After the assignment step of one-dimensional k-means, a cluster contains the readings 2, 4, and 12 with equal weights. Where does the next centroid update place its center?',
    answer: '6',
    distractors: ['4', '7', '18'],
    explanation: 'With assignments fixed, the arithmetic mean minimizes the sum of squared distances: (2 + 4 + 12) / 3 = 6. The median, 4, would minimize absolute distances instead.',
    starterNote: { title: 'Unsupervised and Instance-Based Learning', heading: 'k-means partitional clustering', sourceRef: 'missing_topics/unsupervised_and_instance_based_learning.md' },
  },
  {
    id: 'starter-AI01-em-responsibility',
    stem: 'For an unlabeled point in a two-class mixture, prior probability times class-conditional likelihood is 0.06 for class X and 0.02 for class Y. What responsibility does the EM E-step assign to class X?',
    answer: '0.75',
    distractors: ['0.06', '0.25', '1.00'],
    explanation: 'Responsibilities are posterior probabilities, so the two scores must sum to one after normalization. Class X gets 0.06 / (0.06 + 0.02) = 0.75. Having the larger score does not give it a hard assignment.',
    starterNote: { title: 'Semi-Supervised Learning with EM Using Labeled and Unlabeled Data', heading: 'Mechanics', sourceRef: 'missing_topics/semi_supervised_learning_with_em.md' },
  },
  {
    id: 'starter-AI01-discounted-return',
    stem: 'An episode pays a reward of 2 on the next transition and 6 on the following transition, then ends. With a discount factor of 0.5, what is the return just before the first transition?',
    answer: '5',
    distractors: ['8', '4', '2.5'],
    explanation: 'The next reward has weight 1, and the reward one step later has weight 0.5. The return is 2 + 0.5 × 6 = 5. There is no further reward after termination.',
    starterNote: { title: 'Reinforcement and Ensemble Learning', heading: 'Sequential decisions: HMMs and MDPs', sourceRef: 'missing_topics/reinforcement_and_ensemble_learning.md' },
  },
  {
    id: 'starter-AI01-bootstrap-vote',
    stem: 'A team wants to use ordinary bagging with decision trees for classification. Which procedure should it use?',
    answer: 'Draw a training sample with replacement for each tree and take a majority vote.',
    distractors: [
      'Train successive trees on reweighted cases that earlier trees misclassified, then take a weighted vote.',
      'Train one tree on each disjoint fold and keep only the tree with the highest validation accuracy.',
      'Fit every tree to the full dataset and train a separate classifier to combine their predictions.',
    ],
    explanation: 'Bagging fits trees on bootstrap samples: each draw can repeat a case and leave others out. Voting combines those trees. Changing case weights in response to an earlier tree’s errors is boosting, not bagging.',
    starterNote: { title: 'Reinforcement and Ensemble Learning', heading: 'Ensemble learning', sourceRef: 'missing_topics/reinforcement_and_ensemble_learning.md' },
  },
] satisfies StarterItem<'AI01'>[];
