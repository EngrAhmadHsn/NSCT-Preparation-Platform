# Security Standards and Best Practices

Security standards convert accumulated failure knowledge into checkable obligations; best-practice guides convert it into repeatable engineering procedure. The problem solved is inconsistency: without a shared baseline, "secure" means whatever each developer remembers, reviews miss known bug classes, and customers/regulators cannot compare assurance claims.

## Standards: coding, NIST, FIPS

**Coding standards** define rules and recommendations that eliminate language-specific undefined or dangerous behaviour before review. The SEI CERT coding standards, for example, are organised as rules with non-compliant/compliant code pairs, severity, likelihood, and remediation cost, covering C, C++, Java, Perl, and Android. A rule is not a style preference: it targets a defect with a plausible security consequence, and conformance can be checked manually or by static analysers (where the rule's undecidability is stated). Use a standard as a *baseline*, then add project rules for framework-specific issues (e.g., ORM query construction).

**NIST standards and guidelines** provide risk-based control and engineering guidance. FIPS are mandatory for US federal systems but are widely used as procurement baselines elsewhere. Relevant examples:

- **FIPS 199** — categorise information/systems by potential impact (low/moderate/high) on confidentiality, integrity, availability; the high-water mark drives baseline selection [1].
- **FIPS 200** — minimum security requirements across control families for federal systems.
- **FIPS 140-3** — security requirements for cryptographic modules, with four increasing levels and independent validation; selecting a validated module is not the same as using cryptography correctly [2].
- NIST SP 800-53 supplies the control catalogue; SP 800-218 (SSDF) supplies secure-development practices [3].

## OWASP guides: development, review, testing

OWASP's project guides form a practical triad:

- **Development/Developer Guide** — secure-by-design patterns and controls during construction: input validation, output encoding, authentication/session handling, access control, cryptography, error handling, logging, and secure configuration.
- **Code Review Guide** — review as a distinct verification activity: understand the application and trust boundaries, use checklists and data-flow tracing, prioritise high-risk code (authentication, authorisation, crypto, parsing, file/OS interaction), and record findings with severity and remediation. The guide's workflow is preparation → architecture/entry-point mapping → code review (automated assistance plus manual tracing) → reporting/remediation [4].
- **Web Security Testing Guide (WSTG)** — a stable test-case catalogue organised by information gathering, configuration/deployment, identity/authentication, authorisation, session management, input validation, error handling, cryptography, business logic, and client-side testing; each test has an ID, description, and how to test, supporting repeatable coverage [5].

The three are complementary: the developer guide asks "build it right", the review guide asks "did the code implement the control", and the testing guide asks "does the running system resist the attack".

## Minimal worked example

A login requirement maps to standards as follows: CERT/secure-coding rule forbids constructing SQL by concatenation; the developer guide specifies parameterised queries and generic login errors; code review traces every request parameter from controller to query; WSTG cases cover SQL injection, user enumeration, brute-force resistance, cookie attributes, and TLS. The reviewer's evidence is a traced call path plus test IDs, not "looks fine".

## Common pitfalls

- Citing a standard without selecting applicable rules, a conformance level, or an enforcement mechanism.
- Treating FIPS 140-3 module validation as proof that keys, protocols, and random-number use are correct.
- Running scanners as a substitute for manual review; business-logic and authorisation flaws need human tracing.
- Mixing checklist versions or omitting "not applicable" justification, making coverage unreproducible.

## Sources

[1] NIST FIPS 199, *Standards for Security Categorization of Federal Information and Information Systems*: https://nvlpubs.nist.gov/nistpubs/FIPS/NIST.FIPS.199.pdf
[2] NIST FIPS 140-3, *Security Requirements for Cryptographic Modules*: https://nvlpubs.nist.gov/nistpubs/FIPS/NIST.FIPS.140-3.pdf
[3] NIST SP 800-218, *Secure Software Development Framework*: https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-218.pdf
[4] OWASP Code Review Guide v2 (PDF): https://owasp.org/www-project-code-review-guide/assets/OWASP_Code_Review_Guide_v2.pdf
[5] OWASP Web Security Testing Guide v4.2: https://owasp.org/www-project-web-security-testing-guide/v42/