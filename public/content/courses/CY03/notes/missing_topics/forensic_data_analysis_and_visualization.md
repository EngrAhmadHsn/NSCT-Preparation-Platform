# Forensic Data Analysis and Visualisation

Forensic analysis converts extracted artefacts into a defensible account of events. **Visualisation** supports that reasoning by exposing distributions, sequences and relationships, but a chart is an argument, not evidence by itself. The problem is scale and bias: millions of events can hide the relevant sequence, while an attractive timeline can imply causation or certainty the data does not support [1].

## Analysis mechanics

Start with questions and a time basis. Normalise timestamps to UTC while retaining original values, clock offsets and source. Build a **timeline** of events with source, artefact, confidence and notes; a **super-timeline** (e.g., Plaso-style) combines file-system, logs, browser and registry artefacts. Then filter by entity/host/user and test hypotheses. A gap may mean logging was disabled, rotated, not collected or simply no event occurred — each has different implications [1][2].

Useful techniques:

- **Frequency/distribution analysis:** event counts by hour, host, user, process or destination reveal baselines and outliers. Compare against the same host's normal period, not an arbitrary threshold.
- **Sequence analysis:** order logon -> process start -> network connection -> file write; causality needs more than adjacency.
- **Link analysis:** nodes (accounts, devices, domains, files) and edges (authenticated-to, connected-to, hash-of) show clusters, but an edge is only as reliable as its source.
- **Stacking/long-tail review:** rare values across many hosts can reveal unusual binaries or destinations.

```python
import pandas as pd
events = pd.read_csv("events.csv", parse_dates=["utc_time"])
events = events.sort_values("utc_time")
# Hourly counts per host; gaps and bursts are leads, not conclusions.
counts = events.set_index("utc_time").groupby("host").resample("1h").size()
print(counts[counts > counts.groupby("host").transform("median") * 5])
```

## Visualisation and reporting

Choose the chart for the question: timelines for sequence, histograms/boxplots for distributions, bar charts for category comparison, scatterplots for relationships, and node-link diagrams for small/medium graphs. Label time zone, filters, sample size, aggregation and source. Avoid truncated axes, misleading dual scales, 3-D effects, rainbow colour maps and overplotting that hides density. Use colour-blind-safe palettes and provide a table/text alternative. Preserve the query and data snapshot so another examiner can reproduce the figure [2].

## Common pitfalls

- Plotting local times from several sources as if they share one clock.
- Treating an outlier or correlation as attribution.
- Hiding uncertainty/failed collection behind a polished chart.
- Drawing thousands of nodes into an unreadable "hairball" instead of filtering.
- Cherry-picking the time window to fit a narrative.

## Sources

- [NIST SP 800-86](https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication800-86.pdf)
- [Wireshark documentation — capture analysis and statistics](https://www.wireshark.org/docs/)
- [The Sleuth Kit — timeline and analysis tooling](https://www.sleuthkit.org/)