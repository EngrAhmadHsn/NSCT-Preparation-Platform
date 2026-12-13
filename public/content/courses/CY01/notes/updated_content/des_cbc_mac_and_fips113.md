# DES and FIPS 113 Are Withdrawn

The handout repeats the statement that "the NIST specification, FIPS PUB 113, recommends the use of DES" and presents DES-CBC-MAC as a current message-authentication construction. That guidance is obsolete. FIPS 46-3, the DES standard, was withdrawn by NIST on May 19, 2005, and FIPS 113 was withdrawn on September 1, 2008; neither is a current recommendation. DES has a 56-bit key, giving about 7.2 x 10^16 possible keys, which is searchable with modest resources. NIST SP 800-131A Rev. 2 classifies 56-bit DES as deprecated for applying cryptographic protection and disallows it for that purpose in modern systems. [FIPS 113](https://csrc.nist.rip/pubs/fips/113/final) [FIPS 46-3](https://csrc.nist.gov/pubs/fips/46-3/final) [SP 800-131A Rev. 2](https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-131Ar2.pdf)

The modern replacement for confidentiality is AES (FIPS 197), normally AES-128 or AES-256 in an authenticated-encryption mode such as GCM. For message authentication, use HMAC-SHA-256 or AES-CMAC rather than DES-CBC-MAC. DES-CBC-MAC is only secure for fixed-length messages under one key; variable-length use permits extension-style forgery, and its 64-bit block size creates collision limits. HMAC-SHA-256 is specified by FIPS 198-1 and RFC 2104 and remains acceptable even though SHA-1 collision attacks do not apply to HMAC's keyed construction. [FIPS 197](https://csrc.nist.gov/pubs/fips/197/final) [RFC 6151](https://www.rfc-editor.org/rfc/rfc6151)

```text
# Legacy (do not deploy)
key = 8-byte DES key              # 56 effective bits
tag = leftmost_m_bits(DES_CBC_MAC(key, message))

# Modern (AEAD; includes integrity)
key = random 32 bytes             # AES-256
nonce = random 12 bytes           # unique per message under key
(ciphertext, tag) = AES_256_GCM_Seal(key, nonce, plaintext, aad)
# AES_256_GCM_Open verifies tag before returning plaintext
```

If a separate MAC is required, use `tag = HMAC-SHA-256(mac_key, message)` with an independently generated key and compare tags in constant time. Do not derive the MAC key by reusing the encryption key.

For signature generation, RSA PKCS #1 v1.5 with SHA-256 is specified by RFC 8017 and remains interoperable; RSASSA-PSS is the probabilistic alternative, while RSA with MD5 is not acceptable. The verifier must enforce the expected algorithm identifier rather than accepting any algorithm named inside a received object.

**VU exam vs. modern practice:** for a handout-based exam, know DES rounds, the 56-bit key, and the CBC-MAC construction as historical algorithms; in any real implementation choose AES-GCM or HMAC-SHA-256, because recommending DES/FIPS 113 today is recommending withdrawn cryptography.

## Sources

- [NIST FIPS 113 (withdrawn)](https://csrc.nist.rip/pubs/fips/113/final)
- [NIST FIPS 46-3, Data Encryption Standard (withdrawn)](https://csrc.nist.gov/pubs/fips/46-3/final)
- [NIST SP 800-131A Rev. 2, Transitioning the Use of Cryptographic Algorithms and Key Lengths](https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-131Ar2.pdf)
- [NIST FIPS 197, Advanced Encryption Standard](https://csrc.nist.gov/pubs/fips/197/final)
- [RFC 6151, Updated Security Considerations for the MD5 Message-Digest Algorithm](https://www.rfc-editor.org/rfc/rfc6151)