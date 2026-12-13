# Secure Software and System Properties

**Secure software** is software whose requirements, design, implementation, and operation explicitly preserve security properties under malicious and accidental conditions. The problem it solves is that functional correctness alone does not prevent misuse: a program can compute the right answer yet leak data, accept forged input, or fail open. In this course, "system issues" and "system properties" describe the context in which that security must hold.

## System issues and properties

A software-intensive system is more than code: it includes hardware, networks, users, administrators, data stores, third-party services, and procedures. Security failures commonly emerge from the *interfaces* among these elements (misconfiguration, trust assumptions, patching gaps) rather than from a single defective function. NIST SP 800-160 Vol. 1 argues for engineering security as a lifecycle concern across these socio-technical boundaries, not as a bolt-on feature [1].

The classical security properties are:

- **Confidentiality** — no unauthorised disclosure. Mechanisms: access control, encryption, data classification.
- **Integrity** — no unauthorised or undetected modification. Mechanisms: MACs/signatures, validation, constrained interfaces.
- **Availability** — authorised use when required. Mechanisms: redundancy, quotas, backups, DoS resistance.

Supporting properties include **authenticity** (identity is genuine), **accountability/non-repudiation** (actions bind to an identity and can be audited), **privacy** (personal data is used only for agreed purposes), **safety** (the system does not cause unacceptable harm), **reliability**, and **resilience** (degrade gracefully and recover). These properties can conflict: aggressive logging may improve accountability while harming privacy and performance; redundant always-on services improve availability but enlarge attack surface.

Security is a *system property*, not a component property. Composing individually "secure" parts can produce an insecure whole if trust boundaries, failure modes, and data flows are not analysed together. Specify properties as testable requirements (e.g., "an unauthenticated client shall not read another tenant's records") and validate them at the level where the claim is made.

## Worked procedure: property mapping

For a small online-grade portal:

1. **Identify assets/actors**: student records, credentials, grade database; students, faculty, registrar, external attacker.
2. **Map assets to properties**: credentials → confidentiality/authenticity; grades → integrity/confidentiality; submission deadline → availability.
3. **Locate trust boundaries**: browser↔server (TLS, input validation), application↔DB (parameterised queries, least-privilege account), admin console↔production (MFA, audited session).
4. **Write an abuse case per boundary**: stolen session cookie replays another user; tampered grade parameter; mass login attempts.
5. **Select controls and evidence**: cookie `Secure/HttpOnly/SameSite`, server-side authorisation checks, rate limiting; verify via tests and logs.

## Common pitfalls

- Treating "security" as a synonym for confidentiality only, ignoring integrity and availability.
- Assuming a secure component makes the composed system secure; most real breaches abuse configuration and integration.
- Stating properties vaguely ("the system shall be secure") instead of testable, actor-scoped requirements.
- Ignoring operational states: backup, recovery, maintenance, and disposal change the effective security posture.

## Sources

[1] NIST SP 800-160 Vol. 1, *Systems Security Engineering — Considerations for a Multidisciplinary Approach in the Engineering of Trustworthy Secure Systems*: https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-160v1.pdf
[2] NIST SP 800-12 Rev. 1, *An Introduction to Information Security* (CIA, supporting concepts): https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-12r1.pdf