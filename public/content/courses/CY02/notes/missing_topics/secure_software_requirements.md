# Secure Software Requirements

**Security requirements** are externally observable constraints and capabilities that a system must satisfy to protect assets and stakeholders; they are not implementation wishes. The problem solved is late discovery: if security is expressed only as "use encryption", architecture, data classification, misuse response, and acceptance tests are left undefined, and the result is controls that do not match actual threats.

## Sources of security requirements

1. **Business/mission goals and assets**: what must remain confidential, correct, and available, and the cost of failure. A payment service derives integrity and non-repudiation needs from settlement; a health record derives confidentiality and safety needs.
2. **Laws, regulations, contracts, and standards**: privacy statutes, sector rules, PCI-style contractual duties, and customer security clauses create mandatory obligations. These must be translated into system-specific "shall" statements rather than pasted as citations.
3. **Risk and threat analysis**: threat models, abuse/misuse cases, attack trees, and risk assessments identify required controls. A credential-stuffing threat yields requirements for throttling, MFA, and alerting.
4. **Organisational policy and architecture constraints**: identity standards, logging/retention policy, approved cryptography, data residency, and secure-development policy.
5. **Stakeholder and operational needs**: administrators need auditable recovery; users need usable authentication; incident responders need evidence. Operations and disposal needs (retention, sanitisation, revocation) are requirements too.
6. **Baseline catalogues**: the OWASP Application Security Verification Standard (ASVS) provides verifiable requirements organised by chapter — architecture, authentication, session management, access control, validation, cryptography, error handling/logging, data protection, communications, malicious code, business logic, files/resources, API, and configuration — at levels L1 (basic), L2 (most applications handling sensitive data), and L3 (high-value/safety-critical) [1]. NIST SP 800-53 supplies control-derived requirements for broader systems [2].

## Types of security requirements

- **Functional/security-mechanism requirements**: what the system must do — authenticate users, enforce role checks on every object access, sign audit records, validate all untrusted input, expire sessions.
- **Non-functional/quality requirements**: how well — authentication latency, availability under defined load, log completeness, recovery time, resistance to a specified attack rate. They must be measurable.
- **Data requirements**: classification, ownership, minimisation, retention, encryption at rest/in transit, and secure deletion.
- **Interface/boundary requirements**: trust boundaries, allowed protocols, API authorisation, and third-party assumptions.
- **Assurance/process requirements**: code review, independent testing, vulnerability remediation SLAs, secure configuration, and release gates.
- **Negative requirements / abuse cases**: what must never happen — "no user shall read another tenant's invoice by changing an identifier"; these are often the most testable.

A good requirement is necessary, unambiguous, feasible, and **verifiable**: it states the actor, asset, condition, and observable result. Avoid "military-grade security"; write "after five failed attempts within ten minutes, the account shall be temporarily locked and an audit event generated", with the threshold justified by risk.

## Minimal worked example

Asset: student grades. Sources: registrar policy (integrity), privacy law (confidentiality), threat model (IDOR, session theft). Resulting requirements:

- R1 (access control): a student may read only their own published grades; any other request returns 403 and logs subject/object IDs.
- R2 (integrity): grade changes require a faculty role plus a second-person approval; old value, new value, actor, and timestamp are logged.
- R3 (session): idle timeout 15 minutes; cookies `Secure`, `HttpOnly`, `SameSite`; re-authentication for grade export.
- R4 (assurance): all R1–R3 have automated tests and ASVS L2 verification before release.

Trace each requirement to design element, code location, and test ID.

## Pitfalls

- Copying a catalogue wholesale instead of selecting by risk and recording applicability.
- Requirements without acceptance criteria, owners, or traceability.
- Specifying mechanisms before assets/threats, freezing design prematurely.

## Sources

[1] OWASP, *Application Security Verification Standard (ASVS)*: https://owasp.org/www-project-application-security-verification-standard/
[2] NIST SP 800-53 Rev. 5, *Security and Privacy Controls for Information Systems and Organizations*: https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-53r5.pdf
[3] NIST SP 800-218, *Secure Software Development Framework* (requirements and design practices): https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-218.pdf