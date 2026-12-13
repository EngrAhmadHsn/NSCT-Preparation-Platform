# Digital Forensics Foundations and Process

**Digital forensics** is the disciplined identification, preservation, acquisition, examination, analysis and presentation of data from digital devices so that findings are reliable, reproducible and legally defensible. It differs from ordinary IT troubleshooting: the examiner must preserve evidence and document every action, not simply restore service. A computer expert knows systems; a forensic examiner additionally understands evidence handling, chain of custody, tool validation and the limits of inference [1].

## Core concepts and process

An **artefact** is a data object with investigative meaning (a log entry, registry key, file timestamp, packet capture). An **exhibit** is the preserved item; **chain of custody** records who collected, transferred, stored and examined it, when, why and under what authority. Work on a verified forensic image where possible, keep the original read-only/preserved, and analyse a working copy. Use write blockers for storage acquisition and hash both source and image to demonstrate that acquisition did not alter the data [1][2].

NIST SP 800-86 describes an iterative process integrated with incident response:

1. **Identification:** recognise possible sources and authority to collect.
2. **Preservation:** protect volatile and non-volatile data from change; isolate without destroying evidence.
3. **Collection/acquisition:** capture data using documented methods, including live response when shutdown would lose critical evidence.
4. **Examination:** extract and reduce data (file-system parsing, carving, log filtering) while recording tools/versions/settings.
5. **Analysis:** correlate artefacts to answer questions, test alternative explanations and record timestamps/time zones.
6. **Presentation/reporting:** state methods, findings, limitations and supporting evidence for technical and legal audiences.

The **order of volatility** guides live collection: CPU/registers/cache, RAM and network state, then temporary/disk data, logs and archived media. Memory can reveal running processes, connections and encryption keys that vanish on power-off; disk can reveal persistence and history. The choice between live and dead acquisition is a documented trade-off, not a fixed rule [1][2].

## Worked example

For a suspected compromised workstation: photograph/record state, note time and logged-on user, capture volatile data using a validated kit, then acquire memory and disk with hashes. Create working copies, build a timeline from file-system and event logs, and correlate suspicious process execution with network logs. The report lists the hash values, tool versions, UTC offsets, positive findings and what could not be established (e.g., who was physically at the keyboard).

## Common pitfalls

- Booting the original machine or opening files, changing timestamps and destroying evidence.
- Collecting without authority, scope or a chain-of-custody record.
- Treating tool output as fact without validation or corroboration.
- Reporting a user attribution when the evidence shows only an account or device.
- Forgetting time zones, clock drift and daylight-saving effects in timelines.

## Sources

- [NIST SP 800-86, Guide to Integrating Forensic Techniques into Incident Response](https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication800-86.pdf)
- [NIST SP 800-101 Rev. 1, Guidelines on Mobile Device Forensics](https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication800-101r1.pdf)