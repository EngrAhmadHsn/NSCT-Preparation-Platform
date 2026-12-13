# Secure Software Implementation, Coding, and Development Methodologies

**Secure implementation** is the disciplined translation of a reviewed design into code that preserves security invariants under hostile input and failure. It solves the gap between an architecture diagram and executable behaviour: most exploitable defects — injection, broken access control, unsafe memory handling, leaked secrets — enter at this stage, and secure coding is the set of practices that prevents them from being written or committed [1].

## Secure implementation mechanics

The implementation phase applies a small number of repeatable rules [2]:

- **Input handling**: treat all external data (parameters, headers, files, messages, environment) as untrusted; validate against an allowlist of type, length, range, and format before use.
- **Output handling**: encode at the sink and in the correct context — HTML, attribute, JavaScript, URL, SQL, shell, LDAP — rather than attempting global sanitisation.
- **Safe APIs**: use parameterised queries, memory-safe library functions, and framework authentication/session facilities instead of string-built commands and custom crypto.
- **State and errors**: keep authorisation checks server-side on every request; fail closed; do not expose stack traces, secrets, or internal identifiers; make transactions atomic.
- **Configuration and dependencies**: remove default credentials and debug features, pin and scan third-party components, keep secrets out of source and logs.
- **Language fit**: use compiler/runtime defences — bounds checking, stack canaries, ASLR-compatible builds, warnings-as-errors — but treat them as depth, not as a substitute for correct code [3].

The SSDF groups these obligations into producing well-secured software (PW): secure coding standards, reviewed code, compiler/interpreter warnings addressed, and executable checks integrated into the build [1].

## Development methodologies

Methodology determines where security work is scheduled:

- **Waterfall/V-model**: security requirements and design reviews precede implementation; late change is expensive but documentation and traceability are strong.
- **Agile/Scrum**: work is delivered in short increments, so security is attached to the backlog as abuse cases and acceptance criteria, with "definition of done" including code review, dependency scanning, and passing security tests. Threat modelling is revisited when a story changes a trust boundary.
- **DevSecOps**: builds, tests, packaging, and deployment are automated pipelines; static analysis, secret scanning, dependency and container checks, and infrastructure policy checks run as gates. Frequent small releases reduce the exposure window of a defect and produce an auditable artefact trail [1].

The methodology is less important than ensuring every increment is threat-modelled, reviewed, tested, and shipped with a known vulnerability status.

## Minimal worked example

A login feature in an agile team: the story carries abuse cases (credential stuffing, user enumeration, session fixation). Code uses a vetted identity library, a parameterised user lookup, generic failure messages, rate limiting, and a fresh session identifier after authentication. The pull request must pass peer review and pipeline gates (SAST, dependency scan, unit tests for lockout and cookie flags); only then can it be merged and deployed.

## Pitfalls

- Sanitising input once "for all purposes" instead of encoding per output context.
- Storing secrets or personal data in logs, repositories, or client-side storage.
- Treating a passing scanner as proof of security; scanners miss business-logic and authorisation flaws.
- Ignoring transitive dependencies and build-tool compromise.

## Sources

[1] NIST SP 800-218, *Secure Software Development Framework*: https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-218.pdf
[2] OWASP, *Secure Coding Practices — Quick Reference Guide*: https://owasp.org/www-project-secure-coding-practices-quick-reference-guide/
[3] MITRE CWE, *Weakness catalogue* (memory safety and injection classes): https://cwe.mitre.org/
[4] OWASP, *Application Security Verification Standard*: https://owasp.org/www-project-application-security-verification-standard/