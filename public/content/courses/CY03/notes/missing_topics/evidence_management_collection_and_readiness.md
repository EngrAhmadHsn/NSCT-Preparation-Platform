# Evidence Management, Collection and Readiness

**Evidence management** preserves the identity, integrity and availability of digital material from seizure to disposition. **Forensic readiness** is the organisational preparation that makes this possible before an incident: logging, time synchronisation, retention, asset records, trained responders and legal authority. The problem is that evidence is easy to alter and often short-lived, while incident response is pressured to restore service [1].

## Acquisition and preservation mechanics

For storage, prefer a hardware/software write blocker where appropriate, document the device model/serial and health, and create a forensic image (raw `dd`-style or E01 with case metadata/compression). Hash the source and the resulting image using an accepted algorithm (SHA-256 is common) and verify by re-reading; a hash proves integrity between measurements, not truth of the content. Record bad sectors/read errors and never silently repair the source. Keep original evidence sealed/access-controlled; examinations use verified working copies [1][2].

**Dead acquisition** images a powered-off system and is repeatable; **live acquisition** captures RAM, logged-on sessions, network connections, mounted encrypted volumes and running malware before shutdown destroys them. Live response changes memory and disk, so use documented tools from trusted media, minimise footprint, and record commands/output and timestamps. Capture memory where lawful and useful, then follow the order of volatility. For network evidence, preserve original PCAPs, flow logs and device logs with their time basis.

## Readiness mechanics

A readiness plan defines critical data sources, owners, retention, clock synchronisation (NTP/UTC), centralised tamper-evident logging, sensor placement, legal process, evidence storage, tool validation and exercises. Capacity planning must cover incident-scale logging, not average volume. Keep standard acquisition kits, hash manifests, chain-of-custody forms and report templates. Retention must satisfy both investigation needs and privacy/legal limits; "log everything forever" creates liability and cost [1][2].

**Anti-forensics** includes wiping, timestomping, encryption, log deletion and artefact flooding. Treat anomalies (gaps, impossible timestamps, wiped free space) as findings to corroborate, not proof by themselves; use backups, network telemetry and independent logs. Handle suspected malware only in an isolated, authorised analysis environment.

## Worked example

A readiness exercise for a file server specifies: synchronised UTC, 90-day security logs exported daily to restricted storage, a documented memory-capture procedure, and quarterly restoration tests. During an incident, the responder records the server clock offset, captures RAM, acquires disk through a write blocker, hashes both, and stores the manifest in the case system. A gap in logs becomes a documented limitation, not an assumption that nothing happened.

## Common pitfalls

- Hashing only after examination, or failing to verify the working copy.
- Using the suspect host's own compromised tools for live collection.
- Assuming full-disk encryption protects data after a logged-on live acquisition.
- No time synchronisation/retention, making correlation impossible.
- Letting readiness become indiscriminate surveillance without governance.

## Sources

- [NIST SP 800-86](https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication800-86.pdf)
- [NIST SP 800-101 Rev. 1](https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication800-101r1.pdf)
- [NIST — Computer Forensics Tool Testing](https://www.nist.gov/itl/ssd/software-quality-group/computer-forensics-tool-testing-program-cftt)