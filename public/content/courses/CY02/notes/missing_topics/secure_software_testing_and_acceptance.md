# Secure Software Testing and Acceptance

**Security testing** produces evidence that software behaves correctly under hostile and malformed conditions, not merely that intended features work. It solves the verification gap left by functional tests: a login can return the right page while still permitting enumeration, session fixation, or injection. The aim is repeatable coverage of security requirements and abuse cases, with defects triaged by exploitability and impact and residual risk explicitly accepted before release [1].

## Test methods and where they fit

- **Static application security testing (SAST)** examines source/bytecode without execution; it finds dangerous APIs, taint flows and configuration defects early, but has false positives and cannot see runtime deployment.
- **Dynamic testing (DAST)** exercises a running system through its interfaces; it observes real responses, authentication and headers, but only covers reachable paths.
- **Interactive testing (IAST)** instruments the application during tests to combine runtime context with code location.
- **Fuzzing** supplies generated/mutated inputs to parsers and protocols, checking crashes, hangs, invariant violations and memory errors. Structure-aware fuzzers reach deeper states.
- **Manual review and penetration testing** trace business logic, authorisation and multi-step abuse that automation misses. Keep exploitation authorised, scoped and reproducible.

OWASP's Web Security Testing Guide gives stable test IDs across information gathering, configuration, identity, authentication, authorisation, session management, input validation, error handling, cryptography, business logic and client-side testing [1]. ASVS supplies verification requirements and levels that can be converted into acceptance criteria [2].

## Levels and lifecycle

At **unit level**, test validators, access-control predicates and crypto wrappers. At **integration level**, test middleware ordering, parameter binding, session rotation and service-to-service authentication. At **system level**, run DAST, configuration checks, fuzz targets and end-to-end abuse cases. At **acceptance level**, map each security requirement to evidence: requirement -> control -> test -> result -> owner. A failing high-severity case blocks release; an accepted exception needs an owner, expiry and compensating control.

Security tests must enter CI as regression tests so a fixed defect stays fixed. Dependency scanning and secret scanning complement, but do not replace, application tests. Production incidents and new threat intelligence feed back into the test suite.

## Worked example

For password reset: unit-test token entropy/expiry and one-time use; integration-test that requesting a reset does not reveal whether an account exists; system-test that tokens are not logged or sent to third-party origins; acceptance requires rate limiting, invalidation of old sessions after reset, and generic responses. Evidence is a test report keyed to requirement IDs, not a verbal "tested" statement.

## Common pitfalls

- Treating scanner output as complete assurance; business-logic and authorisation flaws need human tracing.
- Testing only the happy path with valid, short, ASCII input.
- Running destructive tests against production without authorisation, backups or scope.
- Closing a finding without a regression test or retest.
- Accepting risk without a named owner and review date.

## Sources

- [OWASP Web Security Testing Guide v4.2](https://owasp.org/www-project-web-security-testing-guide/v42/)
- [OWASP Application Security Verification Standard](https://owasp.org/www-project-application-security-verification-standard/)