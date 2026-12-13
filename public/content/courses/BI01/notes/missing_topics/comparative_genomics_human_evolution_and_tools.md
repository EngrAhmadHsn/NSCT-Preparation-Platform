# Comparative Genomics, Human Evolution, and Tools

## Definition and problem

Comparative genomics uses similarities and differences among genomes to infer gene function, evolutionary history, and the genetic basis of traits. In human evolution it helps reconstruct population splits, migrations, selection, and admixture with archaic groups such as Neanderthals and Denisovans. The practical problem is a defensible workflow: identify homologous sequences, distinguish orthologs from paralogs, align them correctly, infer trees or population relationships, and annotate results with reliable databases rather than accepting default output uncritically.

## Mechanics: homology, synteny, admixture, and workflow

Orthologs descend from a speciation event and often retain related functions; paralogs descend from duplication and may diverge or partition ancestral functions. Synteny is conserved gene order or colocalization on chromosomes; conserved synteny supports orthology and helps detect rearrangements, while loss of synteny can follow lineage-specific duplications, translocations, or assembly errors. Whole-genome duplication creates many paralogs (ohnologs), and gene trees must be reconciled with species trees. For human evolution, fossil and ancient-DNA evidence supports an African origin of Homo sapiens, multiple dispersals, and limited admixture with archaic humans. Non-African genomes carry Neanderthal ancestry, some Oceanian and Asian populations carry Denisovan ancestry, and African diversity includes deep population structure; exact proportions depend on reference panels and methods. Selection scans (for example, unusually long haplotypes or population differentiation) generate hypotheses, not proof of adaptation.

A standard sequence workflow is: (1) define the biological question and taxon sampling; (2) retrieve sequences and annotations from NCBI or Ensembl; (3) use BLAST to find homologs, checking E-value, query coverage, identity, and database size; (4) infer orthology with reciprocal best hits plus synteny or a dedicated orthology resource; (5) align with MAFFT, inspect and trim unreliable columns; (6) infer a tree with IQ-TREE, using a suitable substitution model and bootstrap or SH-aLRT support; (7) for dated population or species trees, use BEAST with explicit priors and calibration, then check MCMC convergence and effective sample sizes. Ensembl provides gene annotation, comparative genomics, and variant resources; NCBI provides GenBank, BLAST, SRA, and related databases. A BLAST hit alone is not proof of orthology, and a tree is not a final answer until alignment and model sensitivity are checked.

## Worked example: a small comparative analysis

Suppose a human query gene returns a top BLAST hit with E = 10^-80, 95% coverage, and 92% identity, while a second hit from the same species has E = 10^-30, 60% coverage, and 75% identity. The first is a strong homology candidate, but paralogy cannot be settled by score alone. If the first hit is in mouse and lies in a conserved syntenic block with the human gene, orthology is better supported; if two human copies arose by duplication and only one retains synteny, the other may be a paralog. For admixture, a simple f-statistic or D-statistic can test allele-sharing asymmetry, but a significant result must be checked for reference bias, contamination, and alternative demographic models. A BEAST clock estimate should be reported with a 95% highest posterior density interval, not just a point date.

## Pitfalls

Common errors include treating top BLAST hits as automatic orthologs, aligning nonhomologous regions, ignoring assembly quality, over-trimming informative sites, using a species tree from one locus for genome-wide claims, and interpreting bootstrap support as absolute truth. Ancient-DNA estimates are sensitive to reference panels and coverage; admixture dates and percentages are not interchangeable. Human variation does not sort into discrete biological races, and population labels are sampling conveniences, not fixed essences. Avoid uploading sensitive human genotype data to public services without authorization.

Inline citations: [NCBI BLAST](https://blast.ncbi.nlm.nih.gov/Blast.cgi), [MAFFT at EBI](https://www.ebi.ac.uk/Tools/msa/mafft/), [NCBI BLAST](https://blast.ncbi.nlm.nih.gov/Blast.cgi), and [NHGRI comparative genomics](https://www.genome.gov/about-genomics/fact-sheets/Comparative-Genomics-Fact-Sheet).

## Sources

- https://www.ncbi.nlm.nih.gov/books/NBK21091/
- https://www.ebi.ac.uk/Tools/msa/mafft/
- https://blast.ncbi.nlm.nih.gov/Blast.cgi
- https://www.genome.gov/about-genomics/fact-sheets/Comparative-Genomics-Fact-Sheet