# Web TLS Version Policy and AES Key-Size Guidance

## What is deprecated or superseded

Two recommendations in the CS205 handout's ASP.NET MVC hardening topic (Topic no 97, "Use TLS 1.2 for your entire site"; "Use a strong encryption routine such as AES-512") no longer hold.

1. **"TLS 1.2 is the version to use."** TLS 1.3 was standardised as RFC 8446 in August 2018, and the IETF's current Best Current Practice, RFC 9325 (BCP 195, November 2022), requires that TLS 1.0 and TLS 1.1 MUST NOT be used, treats TLS 1.2 as the minimum acceptable version, and recommends TLS 1.3 wherever it is available. RFC 8996 had already formally deprecated TLS 1.0 and TLS 1.1 in March 2021. TLS 1.2 is therefore a floor, not a target.
2. **"AES-512".** No such algorithm exists. FIPS 197 defines AES with exactly three key lengths — 128, 192 and 256 bits — over a 128-bit block; there is no 512-bit AES variant, and NIST's cryptographic standards catalogue (SP 800-175B Rev. 1) lists no approved symmetric cipher with a 512-bit key. Writing `AES-512` in a hardening checklist produces either a configuration error or a silently wrong security claim.

Note that the handout's separate statement "DO NOT: Allow SSL, this is now obsolete" remains correct and is retained below.

## Modern replacement

TLS 1.3 removes the legacy, deliberately negotiable parts of TLS 1.2 (RSA key transport, static DH, RC4, 3DES, MD5/SHA-1 in the handshake, renegotiation, compression) and mandates forward secrecy, so there is nothing to misconfigure. TLS 1.2 must be retained only for compatibility, and when it is, RFC 9325 requires authenticated encryption ciphers and forward-secret key exchange.

Before (handout guidance):

```nginx
# "Use TLS 1.2 for your entire site"
ssl_protocols TLSv1.2;
# "Use a strong encryption routine such as AES-512"
ssl_ciphers AES-512;
```

After (RFC 9325 / FIPS 197):

```nginx
ssl_protocols TLSv1.2 TLSv1.3;                    # TLS 1.3 preferred; 1.2 is the floor
ssl_prefer_server_ciphers off;                    # TLS 1.3 handles preference itself
ssl_ciphers ECDHE-ECDSA-AES256-GCM-SHA384:ECDHE-RSA-AES256-GCM-SHA384;
# 256-bit AES is the largest AES key length that exists (FIPS 197)
```

**VU exam vs modern practice:** the handout's TLS 1.2-only and "AES-512" lines are still what an exam may expect, but in practice a server must offer TLS 1.3 alongside TLS 1.2 and may only name AES-128/192/256 ciphers.

## Sources

- RFC 8446 — The Transport Layer Security (TLS) Protocol Version 1.3: https://www.rfc-editor.org/rfc/rfc8446.html
- RFC 9325 — Recommendations for Secure Use of TLS and DTLS (BCP 195): https://www.rfc-editor.org/rfc/rfc9325.html
- RFC 8996 — Deprecating TLS 1.0 and TLS 1.1: https://www.rfc-editor.org/rfc/rfc8996.html
- NIST FIPS 197 — Advanced Encryption Standard (AES): https://nvlpubs.nist.gov/nistpubs/FIPS/NIST.FIPS.197-upd1.pdf
- NIST SP 800-175B Rev. 1 — Guideline for Using Cryptographic Standards in the Federal Government: https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-175Br1.pdf
