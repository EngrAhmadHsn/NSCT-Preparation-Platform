# Mechanisms of Evolution and Population Genetics

## Definition and problem

Population genetics tracks allele and genotype frequencies to explain evolutionary change. Four mechanisms dominate: natural selection (differential survival or reproduction), genetic drift (random sampling, strongest in small populations), gene flow (migration and admixture), and mutation (new variation, usually weak as a directional force alone). The problem is to predict frequency change, distinguish deterministic from stochastic forces, and quantify diversity in finite or structured populations.

## Mechanics and equations

For a biallelic locus with alleles A (frequency p) and a (frequency q = 1 - p), Hardy-Weinberg equilibrium (HWE) gives genotype frequencies p^2 (AA), 2pq (Aa), and q^2 (aa), so p^2 + 2pq + q^2 = 1. HWE assumes random mating, no selection, no mutation, no migration, and infinite population size; one generation of random mating establishes genotype proportions from allele frequencies, although allele frequencies remain unchanged only while the other assumptions hold. Selection changes p according to mean fitness: for viability selection with fitnesses w_AA, w_Aa, and w_aa, p' = p(p w_AA + q w_Aa) / w-bar, where w-bar = p^2 w_AA + 2pq w_Aa + q^2 w_aa. Drift variance is approximately p q/(2N_e) per generation for a diploid population, with N_e the effective population size. Gene flow homogenizes frequencies; mutation supplies alleles but rarely fixes them quickly without selection or drift. Inbreeding increases homozygosity: F_IS = (H_exp - H_obs)/H_exp, and genotype frequencies become p^2 + Fpq, 2pq(1-F), q^2 + Fpq. N_e is often far below census size because of unequal sex ratios, variance in reproductive success, bottlenecks, and fluctuating size; a bottleneck of a few generations can dominate long-term diversity.

## Worked example: Hardy-Weinberg and a test

In a sample of 500 individuals, 320 are AA, 160 Aa, and 20 aa. Allele frequency p = (2 x 320 + 160)/(2 x 500) = 800/1000 = 0.8, so q = 0.2. Expected HWE counts are AA = 500 x 0.64 = 320, Aa = 500 x 0.32 = 160, aa = 500 x 0.04 = 20. Observed equals expected exactly. Now suppose a bottleneck leaves N_e = 50. Heterozygosity is expected to decay by a factor 1 - 1/(2N_e) = 1 - 1/100 = 0.99 per generation; after 10 generations H_t/H_0 = 0.99^10 = 0.904. About 9.6% of heterozygosity is lost despite no selection, illustrating why small reserves need genetic management. If a migrant pulse adds 5% alleles with p = 0.5, the new p = 0.95(0.8) + 0.05(0.5) = 0.785.

## Pitfalls

HWE is a null model, not a claim that populations are static; failure of HWE can reflect selection, structure, inbreeding, genotyping error, or sampling. A significant chi-square test with large samples may detect trivial departures. Drift does not mean "randomness with no direction"; it has predictable variance and fixation probabilities. N_e is not census N, and a high migration count does not guarantee effective gene flow if migrants fail to reproduce. Mutation-selection balance, not mutation pressure alone, often explains deleterious allele frequencies. Avoid treating p^2 + 2pq + q^2 as applicable to X-linked loci, polyploids, or nonrandom mating without modification.

Inline citations: [Berkeley Evolution](https://evolution.berkeley.edu/) for accessible mechanism summaries; [Molecular Biology of the Cell, NCBI Bookshelf](https://www.ncbi.nlm.nih.gov/books/NBK26863/) for molecular context.

## Sources

- https://evolution.berkeley.edu/
- https://www.ncbi.nlm.nih.gov/books/NBK26863/
- https://www.nature.com/scitable/ebooks/