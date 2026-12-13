# Reinforcement and Ensemble Learning

## Sequential decisions: HMMs and MDPs

A **Hidden Markov model (HMM)** is a probabilistic sequence model with latent state $z_t$, transition distribution $P(z_t|z_{t-1})$, emission distribution $P(x_t|z_t)$, and initial distribution $P(z_1)$. The **Markov assumption** makes the next state depend on the present rather than the full history, and observations depend on the current latent state. Given observations, the forward recursion computes filtered beliefs $\alpha_t(k)=P(x_{1:t},z_t=k)$ by summing over predecessor states; backward messages support smoothing, and the Viterbi max-product recursion finds the most likely state sequence. HMMs solve temporal inference when the state is hidden, but they are not themselves a reward-maximizing control framework. [1]

A **Markov decision process (MDP)** is the tuple $(\mathcal S,\mathcal A,P,R,\gamma)$: states, actions, transition kernel $P(s'|s,a)$, reward function, and discount $\gamma\in[0,1)$. A policy $\pi(a|s)$ induces a trajectory; the return is $G_t=\sum_{l\ge0}\gamma^lR_{t+l+1}$. Value functions satisfy Bellman consistency:
$$V^\pi(s)=\sum_a\pi(a|s)\sum_{s'}P(s'|s,a)[R(s,a,s')+\gamma V^\pi(s')],$$
with optimality replacing the policy average by a maximum over actions. Dynamic programming uses known $P,R$; reinforcement learning estimates behavior from interaction when they are unknown. [1][2]

**Monte Carlo (MC) inference/control** estimates expectations or values by averaging sampled outcomes. First-visit MC prediction averages returns following the first visit to a state in each episode; every-visit MC uses all visits. With sufficient exploration, sample averages approach the expected return, but they have high variance and generally require episodic termination. Temporal-difference methods instead bootstrap from current estimates, trading some bias for lower variance and online updates. [2]

## Exploration versus exploitation

An agent must **exploit** actions currently believed best while **exploring** uncertain actions to improve its estimates. With $\varepsilon$-greedy selection, it chooses a random action with probability $\varepsilon$ and the greedy action otherwise; decaying $\varepsilon$ can preserve early exploration while converging toward exploitation. Pure greedy selection can lock onto a suboptimal action after an unlucky sample, whereas permanent exploration sacrifices reward. Contextual value estimates, confidence bounds, and task-specific exploration schedules formalize this trade-off. [2]

## Ensemble learning

**Ensemble learning** combines hypotheses $h_1,\dots,h_T$. Committees reduce variance when members make partly independent errors: a majority vote can outperform each individual even if all have the same marginal accuracy, provided errors are not perfectly correlated. Diversity can come from different algorithms, samples, features, or random seeds. [3]

**Bagging** (bootstrap aggregating) trains each learner on a bootstrap sample drawn with replacement and averages predictions (regression) or votes (classification). It primarily reduces variance and is especially effective for unstable learners such as deep trees; random forests add randomized feature selection at splits. [3]

**Boosting** trains sequentially, emphasizing examples mishandled by the current ensemble. AdaBoost maintains weights $D_t(i)$, fits a weak learner, computes weighted error $\epsilon_t$, and uses $\alpha_t=\tfrac12\ln((1-\epsilon_t)/\epsilon_t)$; correctly classified weights decrease relative to misclassified ones and the next learner focuses on hard cases. The final classifier is $\operatorname{sign}(\sum_t\alpha_th_t(x))$. Boosting often reduces bias and can also reduce variance, but noisy labels and excessive rounds can cause overfitting. [3]

## Minimal example

Three independent classifiers each with accuracy $0.7$ produce a correct majority when at least two are correct: $P=3(0.7)^2(0.3)+(0.7)^3=0.784$, exceeding $0.7$. If all three always make identical errors, the vote remains $0.7$, illustrating why diversity matters.

## Common pitfalls

- Confusing HMM hidden-state inference with MDP action selection.
- Using greedy action choice forever, so apparently inferior actions are never tested.
- Bagging with highly correlated learners, which yields little variance reduction.
- Boosting noisy labels without regularization, validation, or an appropriate stopping rule.

## Sources

[1] Stanford CS228, *Probabilistic Graphical Models*, https://cs228.stanford.edu/index.html
[2] IBM, *What is reinforcement learning?*, https://www.ibm.com/think/topics/reinforcement-learning ; *What is a Markov decision process?*, https://www.ibm.com/think/topics/markov-decision-process
[3] scikit-learn, *Ensemble methods*, https://scikit-learn.org/stable/modules/ensemble.html ; IBM, *What is ensemble learning?*, https://www.ibm.com/think/topics/ensemble-learning