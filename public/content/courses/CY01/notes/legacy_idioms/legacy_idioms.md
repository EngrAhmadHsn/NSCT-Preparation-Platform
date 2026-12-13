# CS315 legacy idioms — still works, not modern practice

Entries below are working constructions the CS315 handout teaches, but that a current security engineer would replace. They are not removed standards (see `updated_content/` for those); they are algorithms or constructions that remain interoperable but should not be selected for new designs.

## 1. S/MIME: SHA-1 as the required signature hash, MD5 for compatibility

- **Handout usage:** "the specification requires the 160-bit SHA-1 but recommends receiver support for the 128-bit MD5 for backward compatibility with older versions of S/MIME", and immediately afterward, "There is justifiable concern about the security of MD5, so SHA-1 is clearly the preferred alternative" (S/MIME Functionality, handout pp. 2220-2221).
- **Status:** this is a choice between two hashes that are no longer acceptable for signature collision resistance. RFC 6151 says MD5 is "no longer acceptable where collision resistance is required such as digital signatures." RFC 6194 says published attacks on SHA-1 show it is not prudent where collision resistance is required, and notes NIST disallowed SHA-1 for digital signature generation after 2013. An S/MIME v3.2 implementation MUST support SHA-256 and SHA-512; SHA-1 and MD5 are only legacy receive-side compatibility items. [RFC 6151](https://www.rfc-editor.org/rfc/rfc6151) [RFC 6194](https://www.rfc-editor.org/rfc/rfc6194) [RFC 8551](https://www.rfc-editor.org/rfc/rfc8551)
- **Modern form:**

```text
# legacy (handout)
digest = SHA-1(content)                      # or MD5 for old peers
signature = RSA_PKCS1_v1_5_sign(key, digest)

# modern
digest = SHA-256(content)                    # SHA-384/SHA-512 also fine
signature = RSA_PKCS1_v1_5_SHA256_sign(key, digest)
# or RSASSA-PSS with SHA-256; advertise digest OIDs via S/MIME capabilities
```

- **Nuance:** SHA-1 is not "broken everywhere." HMAC-SHA-1 does not rely on collision resistance and is not deprecated by these attacks, and SHA-1 may still appear when verifying old signatures. Do not confuse this with SHA-256, whose identifier and CMS conventions are defined in RFC 5754. New signature generation should use SHA-256 or stronger. [RFC 5754](https://www.rfc-editor.org/rfc/rfc5754)

## Sources

- [RFC 6151 - Updated Security Considerations for the MD5 Message-Digest Algorithm](https://www.rfc-editor.org/rfc/rfc6151)
- [RFC 6194 - Security Considerations for the SHA-0 and SHA-1 Message-Digest Algorithms](https://www.rfc-editor.org/rfc/rfc6194)
- [RFC 8551 - S/MIME 4.0 Message Specification](https://www.rfc-editor.org/rfc/rfc8551)
- [RFC 5754 - Using SHA2 Algorithms with Cryptographic Message Syntax](https://www.rfc-editor.org/rfc/rfc5754)