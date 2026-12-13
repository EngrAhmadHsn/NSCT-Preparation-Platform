# Secure Deployment, Operations, Maintenance and Disposal

Security does not end at acceptance. **Secure deployment** installs a known artefact with a hardened configuration; **secure operations** keeps it observable and patched; **maintenance** controls change; **disposal** removes data and access without leaving a recoverable liability. The problem solved is lifecycle drift: a system that was secure at release becomes exposed through default credentials, stale dependencies, orphaned accounts, verbose logs, or discarded media [1].

## Deployment mechanics

Build once and promote the same signed artefact through test to production. Verify provenance/integrity, use infrastructure and configuration as reviewed code, and inject secrets at runtime from a managed store rather than baking them into images or repositories. Apply least privilege to service accounts, default-deny network policy, TLS for remote administration, secure headers/cookies where applicable, and disabled debug/default accounts. Keep a tested rollback path and database-migration backups.

## Operations and maintenance

Centralise security-relevant logs with synchronised time, protected retention and alerting; do not log secrets or unnecessary personal data. Monitor availability, authentication anomalies, privilege changes and dependency/vulnerability advisories. Patch through a risk-based cadence: emergency for actively exploited exposure, scheduled for routine updates, with regression tests before rollout [1]. Re-run threat modelling when architecture, identity providers or trust boundaries change. Maintain an inventory/SBOM so a newly disclosed component vulnerability can be located quickly, and rehearse incident response and restoration.

Maintenance includes certificate/key rotation, access recertification, backup restoration tests, capacity review and removal of unused features. An end-of-life component must be isolated, replaced or covered by a documented compensating control; "still works" is not a support strategy.

## Disposal

Decommission in order: approve and record the asset/data owner; export required records; revoke credentials, certificates, DNS/firewall/identity entries; preserve required evidence/logs; then sanitise media. NIST SP 800-88 distinguishes **clear**, **purge** and **destroy** according to media and confidentiality; cryptographic erase is appropriate only when all target data was strongly encrypted and keys are reliably destroyed. Verify sanitisation and keep a certificate of destruction where required [2].

## Worked example

Retiring a virtual server: snapshot required audit records, remove it from monitoring only after approval, revoke its cloud role and SSH keys, delete load-balancer/DNS entries, terminate the instance, then destroy or crypto-erase attached volumes and verify backups containing sensitive data follow the retention schedule. A checklist records who approved each step and the evidence.

## Common pitfalls

- Deploying directly from a developer machine or rebuilding differently per environment.
- Treating deletion of a VM as proof that replicas, snapshots and backups were erased.
- Rotating application secrets without restarting dependent services or revoking old values.
- Keeping logs indefinitely without a lawful retention purpose.
- Deferring EOL upgrades until an emergency migration.

## Sources

- [NIST SP 800-40 Rev. 4, Guide to Enterprise Patch Management Planning](https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-40r4.pdf)
- [NIST SP 800-88 Rev. 1, Guidelines for Media Sanitization](https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-88r1.pdf)