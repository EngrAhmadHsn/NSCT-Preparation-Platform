# Common Vulnerabilities and Defensive Controls

Secure design fails at the point where untrusted input reaches an interpreter, a memory operation, or a trust decision. A **software vulnerability** is a defect that lets input or state violate a security property; an **exploit** is the concrete method of triggering it. The defensive problem is not memorizing payloads but identifying the unsafe operation, the reachable data flow, and the control that restores the invariant. Weakness classes are catalogued by CWE and, for web applications, the OWASP Top 10.

## Mechanics of the main classes

- **Buffer overflow (CWE-120).** A write exceeds the destination object, corrupting adjacent memory. In native code this can alter control data. Controls: bounds-checked APIs, length-aware buffers, memory-safe languages, compiler hardening (stack protectors, ASLR-compatible builds) and fuzzing. Never use unbounded `gets`-style input.
- **Format-string bug (CWE-134).** Attacker-controlled text is passed as the *format*, not as data: `printf(user)` permits unintended reads/writes; `printf("%s", user)` does not. Use fixed format strings and compiler format warnings.
- **SQL injection.** Concatenating input into SQL changes the query's parse tree. Parameterised queries/prepared statements bind values separately from syntax, so input cannot become SQL. An ORM helps only when raw-SQL escape hatches are avoided. Allowlist validation is defence in depth, not the primary fix.
- **Cross-site scripting (XSS).** Untrusted data is interpreted as active web content. Apply contextual output encoding (HTML text, attribute, JavaScript, URL), sanitise permitted rich HTML with a vetted library, and deploy a restrictive Content-Security-Policy as an additional layer.
- **Cross-site request forgery (CSRF, CWE-352).** A victim's browser is induced to send an authenticated state-changing request. Use anti-CSRF tokens bound to the session, `SameSite` cookies, origin checks and re-authentication for sensitive actions; do not rely on "secret" URLs.
- **Session management (CWE-384).** Predictable or unrotated identifiers permit fixation/hijacking. Generate identifiers with a CSPRNG, set `Secure`, `HttpOnly` and appropriate `SameSite` attributes, rotate the ID after login/privilege change, expire idle/absolute sessions, and invalidate server-side state on logout.
- **Polymorphic malware.** Polymorphic/metamorphic code changes its byte appearance while preserving behaviour, defeating simple hash/signature matching. Defence is layered: patching and application control prevent execution; behaviour/heuristic detection, sandbox detonation, EDR telemetry and rapid containment detect actions rather than bytes. Do not treat one antivirus signature as proof of safety.

## Worked example

```python
# Unsafe: one query string mixes code and data
cur.execute("SELECT * FROM users WHERE email = '" + email + "'")

# Safe: value is bound, never parsed as SQL
cur.execute("SELECT id, password_hash FROM users WHERE email = %s", (email,))
```

For a login form, combine this with a generic failure message, rate limiting, secure session-cookie flags and a fresh session ID after authentication.

## Common pitfalls

- Escaping input once "for everything" instead of parameterising SQL and encoding per output context.
- Client-side validation treated as a security boundary.
- CSRF tokens checked only for presence, not tied to the user's session.
- Assuming HTTPS prevents XSS or injection; it protects transport, not application parsing.

## Sources

- [OWASP — SQL Injection](https://owasp.org/www-community/attacks/SQL_Injection)
- [OWASP — Cross Site Scripting](https://owasp.org/www-community/attacks/xss/)
- [OWASP — CSRF](https://owasp.org/www-community/attacks/csrf)
- [MITRE CWE-120, CWE-134, CWE-352, CWE-384](https://cwe.mitre.org/data/definitions/120.html)