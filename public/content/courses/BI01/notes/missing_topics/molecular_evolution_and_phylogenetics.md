# Molecular Evolution and Phylogenetics

## Definition and problem

Molecular evolution studies how DNA, RNA, and protein sequences change and how those changes record descent, selection, and demographic history. Phylogenetics reconstructs branching relationships from shared derived characters, while the coalescent traces sampled gene copies backward to common ancestors. The core problems are estimating substitution rates, choosing models that approximate sequence change, building and rooting trees, quantifying uncertainty, and avoiding the assumption that one gene tree always equals the species tree.

## Mechanics: clocks, models, trees, and coalescence

A molecular clock proposes that substitutions accumulate at a roughly constant rate. For divergence d and rate r, t = d/(2r) for two lineages. Clocks are often relaxed because rates vary among branches. Selection on coding sequence is commonly summarized by dN/dS (omega): dN is nonsynonymous substitutions per nonsynonymous site and dS is synonymous substitutions per synonymous site. omega < 1 suggests purifying selection, omega approximately 1 is consistent with neutrality, and omega > 1 suggests positive selection, though averaging across a gene can hide episodic selection. Substitution models include JC69 (equal base frequencies and one rate), K80 (transition/transversion bias), HKY85 (unequal base frequencies plus bias), and GTR (separate rates and frequencies); gamma-distributed rates across sites and invariant sites accommodate heterogeneity. Distance methods compute pairwise distances and neighbor joining (NJ) iteratively joins neighbors; maximum likelihood (ML) searches tree and model parameters maximizing P(data | tree, model); Bayesian inference samples the posterior P(tree, model | data) using MCMC with priors. Bootstrap resampling of alignment columns estimates clade support but is not the probability that a clade is true. Rooting uses an outgroup, a molecular clock, or midpoint rooting with assumptions. The coalescent models how lineages merge backward in time; for a diploid population of size N_e, expected pairwise coalescence is about 2N_e generations (haploid scaling differs). Incomplete lineage sorting explains why gene trees can differ from the species tree, especially at short internal branches.

## Worked example: clock and dN/dS

A gene alignment shows d = 0.06 substitutions per site. With r = 3 x 10^-9 substitutions per site per year, t = 0.06/(2 x 3 x 10^-9) = 10^7 years. If a branch has dN = 0.02 and dS = 0.08, omega = 0.25, consistent with predominant purifying selection. To test positive selection at a few codons, use codon models comparing site classes rather than relying on this average. For tree support, 1,000 bootstrap replicates with 95% support for a clade mean the signal is stable to column resampling under the chosen method; it does not prove the model is correct.

## Pitfalls

Saturation at deep divergences makes observed differences underestimate true substitutions; model choice matters. A strict clock across all branches can be badly biased, and calibration errors propagate. NJ is fast but discards information relative to ML or Bayesian approaches; Bayesian posterior probabilities can be high under a poor model. Long-branch attraction can mislead both parsimony and model-based methods when model fit is poor. dN/dS > 1 is not required for adaptation at every site, and dS can be affected by selection on codon usage. Gene-tree discordance is expected from incomplete lineage sorting, duplication/loss, and hybridization; concatenation can mask it. Always inspect alignment quality, trimming sensitivity, and convergence diagnostics.

Inline citations: [NCBI Bookshelf](https://www.ncbi.nlm.nih.gov/books/NBK26863/) for molecular foundations; [Nature Scitable ebooks](https://www.nature.com/scitable/ebooks/) for sequence evolution and tree concepts.

## Sources

- https://www.ncbi.nlm.nih.gov/books/NBK26863/
- https://www.nature.com/scitable/ebooks/
- https://evolution.berkeley.edu/