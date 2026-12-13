# Semi-Supervised Learning with EM Using Labeled and Unlabeled Data

**Semi-supervised learning** uses a small labeled set $\{(x_i,y_i)\}_{i=1}^{l}$ together with a larger unlabeled set $\{x_j\}_{j=l+1}^{l+u}$, where obtaining features is cheap but labels are expensive. The goal is to exploit the marginal distribution $p(x)$ to improve a supervised predictor. A standard probabilistic approach is a **generative mixture model** fitted by the **Expectation-Maximization (EM) algorithm**; scikit-learn describes EM as iterative estimation with latent variables and provides semi-supervised and mixture-model implementations. [1][2]

## Mechanics

Assume $K$ classes and class-conditional densities $p(x|y=k;\theta_k)$ with mixing weights $\pi_k=P(y=k)$. For a labeled point, $y_i$ is observed; for an unlabeled point, the class is a latent variable $z_j$. EM maximizes the observed-data log-likelihood, including $\sum_j\log\sum_k\pi_kp(x_j|y=k;\theta_k)$, rather than treating unknown labels as observed facts. [2]

1. **Initialize** $\theta$ using labeled data, or fit an initial mixture with a sensible partition/regularization.
2. **E-step:** compute posterior responsibilities for each unlabeled point:
$$r_{jk}=P(z_j=k|x_j,\theta^{(t)})=\frac{\pi_k^{(t)}p(x_j|k;\theta_k^{(t)})}{\sum_{m}\pi_m^{(t)}p(x_j|m;\theta_m^{(t)})}.$$
For labeled points, the observed label contributes a hard assignment.
3. **M-step:** update parameters using expected complete-data sufficient statistics. With Gaussian components, weighted means and covariances are
$$\mu_k=\frac{\sum_j r_{jk}x_j}{\sum_jr_{jk}},\qquad
\Sigma_k=\frac{\sum_jr_{jk}(x_j-\mu_k)(x_j-\mu_k)^T}{\sum_jr_{jk}},$$
plus $\pi_k=(\sum_jr_{jk})/n$ (labeled observations included with their known class weights). Other exponential-family mixtures use their corresponding weighted updates.
4. **Iterate** until the observed log-likelihood improvement falls below a tolerance; retain the fitted classifier for posterior inference. [2]

Each EM iteration increases the observed-data likelihood (up to numerical precision), but EM generally converges only to a local maximum or saddle-like solution and is sensitive to initialization. The mixture assumption supplies the inductive bias: unlabeled data help only when the model's components align with actual classes. Wrong component structure can reinforce early mistakes, a failure often called confirmation bias. Model selection still needs labeled validation data; unlabeled likelihood alone does not establish classification accuracy. [1][2]

## Short worked example

Suppose two Gaussian components currently assign an unlabeled point $x$ responsibilities $r_1=0.8$ and $r_2=0.2$. It contributes weight $0.8$ to $\mu_1,\Sigma_1$ and $0.2$ to $\mu_2,\Sigma_2$, not a hard `class 1` label. A nearby labeled class-1 point contributes its full weight to component 1. After all responsibilities are recomputed in the next E-step, these soft assignments can change.

## Common pitfalls

- Treating an unlabeled point's current most likely class as ground truth; EM uses soft responsibilities.
- Assuming more unlabeled data always helps: distribution shift or model misspecification can reduce accuracy.
- Ignoring singular covariances in Gaussian mixtures; regularization/constraints stabilize estimation.
- Reporting training likelihood instead of held-out labeled classification performance.

## Sources

[1] scikit-learn, *Semi-supervised learning*, https://scikit-learn.org/stable/modules/semi_supervised.html
[2] scikit-learn, *Gaussian mixture models* (EM estimation and convergence), https://scikit-learn.org/stable/modules/mixture.html