# Naming and DNS Security

The handout's only substantive DNS material is packet-filtering rules that permit or deny port 53; the NSCT outline expects naming and DNS security itself. DNS is a distributed, hierarchical naming database: a resolver maps a name such as `www.example.com` to resource records (RRs) by querying root, top-level-domain, and authoritative servers. Each RR has an owner name, type, class, TTL, and RDATA. Important types are A/AAAA (IPv4/IPv6 address), NS (delegation), CNAME (alias), MX (mail exchanger), SOA (zone authority and serial), PTR (reverse mapping), and TXT. Resolution is normally iterative from the recursive resolver's side and recursive from the stub client's side; responses are cached for the TTL to reduce latency and load. [RFC 1034](https://www.rfc-editor.org/rfc/rfc1034) [RFC 1035](https://www.rfc-editor.org/rfc/rfc1035)

The security problem is that classic DNS has no origin authentication. A forged UDP reply that matches the query name, 16-bit transaction ID, destination port, and question section can be accepted before the real answer arrives. Kaminsky-style cache poisoning uses many random subdomains and additional-section glue to raise the success probability, causing a resolver to cache an attacker's NS/A records. Other threats include zone-transfer information leakage (AXFR), registrar/account takeover, dangling CNAMEs, DNS tunneling for exfiltration/command-and-control, amplification/reflection DDoS, and malicious wildcard or typo-squatting names. DNS is also a trust dependency: TLS certificates, email routing, and service discovery inherit DNS failures.

Defenses are layered. Authoritative servers should restrict AXFR to known secondaries, use TSIG for authenticated transfers, run current patched software, hide version strings, apply response-rate limiting, and deploy DNSSEC signing with monitored key rollovers. Recursive resolvers must not be open to the Internet; they should randomize the 16-bit transaction ID and source port, use 0x20 query-name randomization, cache validated answers, and minimize outgoing information through QNAME minimization. RFC 5452's forgery-resilience measures remain relevant for unsigned zones; RFC 7816 defines QNAME minimization so a resolver sends only the labels needed at each delegation instead of the full query name. [RFC 5452](https://www.rfc-editor.org/rfc/rfc5452) [RFC 7816](https://www.rfc-editor.org/rfc/rfc7816) Clients should use a validating resolver and treat DNSSEC BOGUS as failure; DNS over TLS/HTTPS protects the stub-to-resolver hop but does not make an unsigned domain authentic. DNSSEC supplies signed origin authentication and denial of existence, not encryption.

Minimal secure-resolution check:

```text
answer = query(resolver, "host.example", AAAA)
if answer.rcode == SERVFAIL: fail closed (may be DNSSEC BOGUS)
verify answer came from configured resolver over authenticated transport
if zone is signed: require AD/validated chain; never accept unsigned substitution
log TTL, source, RRSIG status; alert on unexpected NS/A changes
```

Pitfalls: a firewall rule allowing outbound 53 is not "DNS security"; changing TTL does not create authenticity; a private zone still needs access control; a reverse PTR record does not prove identity; and blocking all DNS except one resolver can break DNSSEC validation or failover. Incident response should preserve resolver cache/logs and query pcaps, compare authoritative and recursive views, and flush only after evidence capture.

## Sources

- [RFC 1034 - Domain Names: Concepts and Facilities](https://www.rfc-editor.org/rfc/rfc1034)
- [RFC 1035 - Domain Names: Implementation and Specification](https://www.rfc-editor.org/rfc/rfc1035)
- [RFC 5452 - Measures for Making DNS More Resilient against Forged Answers](https://www.rfc-editor.org/rfc/rfc5452)
- [RFC 7816 - DNS Query Name Minimisation to Improve Privacy](https://www.rfc-editor.org/rfc/rfc7816)