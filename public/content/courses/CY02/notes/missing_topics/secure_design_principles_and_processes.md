# Secure Software Design Principles and Processes

**Secure software design** is the activity of converting security requirements into an architecture whose components, trust boundaries, and failure behaviour enforce those requirements before code exists. The problem it solves is structural weakness: a correct implementation of a bad design still exposes data, and defects found after deployment cost far more to remove than those caught at design. The goal is not "adding security features" but making the secure behaviour the default behaviour of the system.

## Design considerations

Design begins with assets, actors, trust boundaries, and the cost of compromise. A web shop treats the browser as hostile, places the authorisation decision on the server, and draws a trust boundary between the application tier and the database. Cross-cutting constraints — data classification, identity provider, approved cryptography, deployment platform, legal residency, and operability — are recorded as architectural drivers, so that component choices remain consistent with them [1].

## IT security principles and secure design principles

Classical design principles are translated into checkable rules [2]:

- **Least privilege**: every subject gets the minimum rights for the minimum time; a reporting job receives a read-only database role.
- **Fail-safe defaults / default deny**: access is denied unless a rule explicitly grants it; an exception must not leave a partially authorised state.
- **Economy of mechanism and simplicity**: small, reviewable controls; a single central authorisation service beats duplicated checks.
- **Complete mediation**: every access is checked, every time, including cached and background paths.
- **Separation of privilege and duties**: no single principal completes a sensitive transaction alone.
- **Least common mechanism and isolation**: shared state is minimised; tenants and processes are sandboxed.
- **Open design and psychological acceptability**: security must not depend on secrecy of the design, and controls must remain usable.

NIST SP 800-218 (SSDF) expresses the same intent as practices: protect all forms of code, review the design for security, use standardised and well-vetted components, and reuse secure design patterns instead of inventing new ones [1].

## Design process mechanics

1. Build a **data-flow model**: external entities, processes, data stores, flows, and trust boundaries.
2. **Threat-model** each boundary (spoofing, tampering, repudiation, information disclosure, denial of service, elevation of privilege) and map each threat to a design control.
3. Select **architecture patterns**: central authentication, server-side authorisation, parameterised data access, output encoding at the rendering context, queue isolation for untrusted work, and append-only audit logging.
4. Define **security invariants** that must hold globally, for example "no request reaches a tenant object without a tenant-scoped authorisation check".
5. Record decisions in design reviews and **trace** each requirement to a component, interface, and verification test.

The result is a design whose security properties can be reasoned about and tested, not just asserted.

## Minimal example

Requirement: a student may read only their own result. Design: a single `ResultService` authorises `subject.id == result.ownerId` on every call (complete mediation), returns 403 otherwise (fail-safe default), exposes no direct database handle to controllers (isolation), and logs subject, object, decision, and timestamp (accountability). The invariant is that no controller can bypass `ResultService`; the test suite asserts horizontal access between two student accounts fails.

## Pitfalls

- Client-side-only checks and hidden URLs treated as access control.
- Designing the happy path while ignoring error, recovery, and administrative paths.
- Custom cryptography or session schemes instead of vetted platform mechanisms.
- Unreviewed trust in third-party components and internal network callers.

## Sources

[1] NIST SP 800-218, *Secure Software Development Framework (SSDF) Version 1.1*: https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-218.pdf
[2] MIT OpenCourseWare, *Computer Systems Security* (design principles and least privilege): https://ocw.mit.edu/courses/6-858-computer-systems-security-fall-2014/
[3] OWASP, *Application Security Verification Standard* (architecture and design requirements): https://owasp.org/www-project-application-security-verification-standard/