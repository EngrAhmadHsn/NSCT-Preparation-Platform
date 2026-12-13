# DNSSEC

DNSSEC (Domain Name System Security Extensions) adds origin authentication and integrity to DNS responses; it does not provide confidentiality. Plain DNS accepts any matching reply, so an off-path attacker who guesses the 16-bit transaction ID and UDP port can forge a cached A or NS record (cache poisoning). DNSSEC makes validators reject forged RRsets because authoritative data is digitally signed. The extensions are specified in RFC 4033 (introduction), RFC 4034 (new resource records), and RFC 4035 (protocol modifications). [RFC 4033](https://www.rfc-editor.org/rfc/rfc4033)

The mechanism is a chain of trust built from four record types. A zone signs each RRset with its private Zone Signing Key (ZSK), producing an RRSIG containing the type covered, algorithm, key tag, signer's name, validity interval, and signature. A DNSKEY RRset publishes the public keys; a Key Signing Key (KSK) signs the DNSKEY RRset; and a DS record in the parent zone carries a hash of the child's KSK. Validation starts at a configured trust anchor (the root KSK in the public hierarchy) and follows DS/DNSKEY links downward. For every answer, the resolver must find a valid RRSIG made by a key that chains to a trust anchor. RFC 4035 requires the validator to check signature validity, signer-name authorization, and the RRSIG time window, using canonical RR ordering and lowercase-normalized names. [RFC 4034](https://www.rfc-editor.org/rfc/rfc4034) [RFC 4035](https://www.rfc-editor.org/rfc/rfc4035)

Authenticated denial is essential: NSEC records form a canonical-order chain of owner names, proving that a name or type does not exist. NSEC can be walked to enumerate a zone; NSEC3 instead hashes owner names with a salt and iteration count to make casual enumeration harder (it is not encryption). Keys must be rolled before RRSIG expiration: a ZSK rollover prepublishes the new DNSKEY, signs with both keys, then removes the old key; a KSK rollover requires updating the parent DS. Failure to roll on time creates an outage because validating resolvers return SERVFAIL, not merely a warning. NIST SP 800-81-2 gives deployment guidance on key sizes, rollover, and signing practices. [NIST SP 800-81-2](https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-81-2.pdf)

Minimal validation logic:

```text
trust_anchor = root KSK
for each delegation from root to target zone:
    fetch DNSKEY, verify self-signature with KSK
    fetch DS from parent, verify hash matches child KSK
answer RRset RRSIG verifies with zone ZSK AND signer chains to trust_anchor
    -> AD (Authenticated Data)
else if denial proven by valid NSEC/NSEC3 -> NXDOMAIN/NODATA, authenticated
else -> BOGUS; validating resolver returns SERVFAIL
```

Operational pitfalls: DNSSEC protects only signed zones and validating resolvers; a validating stub behind a non-validating recursive resolver still trusts that last hop. UDP fragmentation and large DNSKEY/RRSIG responses make path-MTU and EDNS handling important. Signature inception/expiration times make clock synchronization a security dependency. Signing does not stop an attacker replaying an old but still-valid signed answer until expiry, and it does not encrypt queries. RFC 5452 also shows that source-port and transaction-ID randomization remain necessary for non-DNSSEC names. [RFC 5452](https://www.rfc-editor.org/rfc/rfc5452)

## Sources

- [RFC 4033 - DNS Security Introduction and Requirements](https://www.rfc-editor.org/rfc/rfc4033)
- [RFC 4034 - Resource Records for the DNS Security Extensions](https://www.rfc-editor.org/rfc/rfc4034)
- [RFC 4035 - Protocol Modifications for the DNS Security Extensions](https://www.rfc-editor.org/rfc/rfc4035)
- [RFC 5452 - Measures for Making DNS More Resilient against Forged Answers](https://www.rfc-editor.org/rfc/rfc5452)
- [NIST SP 800-81-2 - Secure Domain Name System (DNS) Deployment Guide](https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-81-2.pdf)