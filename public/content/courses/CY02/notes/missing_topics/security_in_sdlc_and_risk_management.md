# Security in the SDLC and Risk Management

**Security in the SDLC** means every lifecycle phase produces security artefacts and passes security gates. It solves the "bolt-on security" failure mode where vulnerabilities are discovered only after deployment, when fixes cost most and architectural flaws may be unfixable. **Risk management** supplies the prioritisation logic: not all weaknesses deserve equal effort, so threats and business impact decide what must be fixed first.

## Security across lifecycle phases

NIST SP 800-218 (Secure Software Development Framework, SSDF) groups practices into four families: **Prepare the Organization** (roles, toolchains, criteria for security checks), **Protect the Software** (protect code, secrets, and build pipelines from tampering), **Produce Well-Secured Software** (threat modelling, secure design, secure coding, review/test, vulnerability response), and **Respond to Vulnerabilities** (intake, triage, remediation, disclosure, root-cause feedback) [1].

A practical mapping to a conventional SDLC:

- **Requirements**: derive security requirements, abuse cases, compliance obligations.
- **Design**: architecture risk analysis, threat models, trust boundaries, security controls.
- **Implementation**: secure coding standards, peer review, SAST/dependency scanning, protected commits.
- **Verification**: security test plans, DAST/fuzzing, penetration tests, regression of fixed flaws.
- **Release/deployment**: signed builds, hardened configuration, secrets management, acceptance gate.
- **Operations/maintenance**: monitoring, patching, incident response, re-assessment on change.
- **Disposal**: data sanitisation, key revocation, archive/retention decisions.

Microsoft's SDL operationalises the same idea with mandatory activities, training, and "security bugs" tracked as release-blocking work items; gates require, for example, threat-model approval and no unresolved critical findings [3]. The invariant is **traceability**: requirement → design control → code → test evidence → release decision.

## Risk management mechanics

Risk is commonly expressed as a function of **likelihood** and **impact**, not as a raw vulnerability count. NIST SP 800-30 Rev. 1 defines the process: prepare/frame, **assess** (identify threat sources and events, vulnerabilities, likelihood, impact), **respond** (accept, avoid, mitigate, transfer/share), and **monitor** (track risk posture and the effectiveness of responses) [2]. Key distinctions:

- **Threat** = circumstance/event with potential to cause harm; **vulnerability** = weakness; **risk** = the combination's effect on objectives.
- Risk assessment must be scoped to an asset/system and a time frame; scores are decision aids, not physical measurements.
- **Residual risk** remains after controls; it must be explicitly accepted by an authorised owner.

Lightweight quantification: with asset value `AV`, exposure factor `EF` (fraction lost per event), and annualised rate of occurrence `ARO`, single-loss expectancy is `SLE = AV × EF` and annualised loss expectancy is `ALE = SLE × ARO`. A control is economically justified when `ALE_before − ALE_after` exceeds its annualised cost, subject to legal/safety constraints that override pure cost-benefit.

## Worked example

Threat: credential-stuffing against a portal. Likelihood: high (public login, breached password corpora). Impact: high (account takeover, privacy breach). Response: mitigate with MFA, rate limiting, breached-password screening, and alerting; transfer part via cyber insurance; accept the small residual after monitoring. Map each control to an SSDF practice, a test, and an owner, then re-score residual risk at release and quarterly.

## Common pitfalls

- Using CVSS score as "the risk" without considering asset value, exploitability in context, and exposure.
- Performing threat modelling once, then ignoring material architecture changes.
- Accepting risk implicitly (no decision, no owner, no expiry).
- Treating compliance checklists as proof of low risk; they are baselines, not substitutes for analysis.

## Sources

[1] NIST SP 800-218, *Secure Software Development Framework (SSDF) Version 1.1*: https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-218.pdf
[2] NIST SP 800-30 Rev. 1, *Guide for Conducting Risk Assessments*: https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication800-30r1.pdf
[3] Microsoft SDL recommended practices: https://www.microsoft.com/en-us/securityengineering/sdl/practices