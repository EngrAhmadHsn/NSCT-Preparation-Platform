# Symmetric and Asymmetric Cryptography

## Definition and the problem it solves

Symmetric cryptography uses one shared secret key for both encryption and decryption; asymmetric (public-key) cryptography uses a mathematically linked key pair — a public key that anyone may hold and a private key that never leaves its owner. The problem is key distribution and scale: with `n` parties a symmetric scheme needs `n(n-1)/2` distinct secrets and no way to establish one over an untrusted channel, while a public-key scheme needs only `n` private keys and publishes the rest. The cost is speed: symmetric primitives are hardware-accelerated and roughly two to three orders of magnitude faster per byte than public-key operations, so real systems use a hybrid — public-key to establish a short-lived symmetric key, symmetric to carry the data.

## Mechanics

**Symmetric.** AES (FIPS 197) is a 128-bit block cipher with 128-, 192- or 256-bit keys. A block cipher is used through a mode of operation: ECB leaks structure because identical plaintext blocks produce identical ciphertext, and CBC requires an unpredictable IV plus a separate integrity mechanism. Modern practice is an AEAD construction such as AES-GCM, whose interface (RFC 5116) binds a nonce, the ciphertext and optional associated data into one authenticated tag — encrypt-then-authenticate is built in. The critical invariant is that a nonce must never repeat under the same key: a single GCM nonce reuse exposes the authentication key and lets an attacker forge tags. Message authentication outside AEAD uses HMAC (RFC 2104).

**Asymmetric.** RSA (RFC 8017) offers encryption/decryption and signatures; raw "textbook" RSA is insecure, so only OAEP for encryption and PSS for signatures should be used, with padding checked before any other processing. Elliptic-curve schemes such as X25519 (RFC 7748) give equivalent security with far smaller keys. Equivalent strengths per NIST SP 800-57 Part 1 Rev 5: 128-bit symmetric ≈ 3072-bit RSA ≈ 256-bit ECC; 112 bits is the floor through 2030 and 128 bits is required beyond. Public-key primitives are also vulnerable to Shor's algorithm, which is why FIPS 203 standardised ML-KEM, a lattice-based key-encapsulation mechanism, for post-quantum key establishment.

**Hybrid.** HPKE (RFC 9180) formalises the KEM/DEM pattern: encapsulate a fresh symmetric key to the recipient's public key, then encrypt the payload with an AEAD under that key. The symmetric key is single-use, so its compromise never exposes past sessions.

## Minimal example

```text
# Hybrid encryption (KEM/DEM), sender side
kem_out   = KEM.Encap(recipient_public_key)      # -> shared_secret, enc
key       = KDF(shared_secret, "aead-key")
nonce     = random_96_bit()
ct, tag   = AES_GCM(key, nonce, plaintext, aad=enc)
send(enc, nonce, ct, tag)                        # recipient decapsulates with its private key
```

The recipient runs `KEM.Decap(private_key, enc)`, derives the same `key`, and AEAD verification fails loudly if any of `enc`, `nonce`, `ct` or `tag` was altered.

## Common pitfalls

- Using ECB, or reusing a GCM nonce/IV, which breaks confidentiality or authenticity outright.
- Encrypting without authenticating: CBC ciphertext is malleable, so an attacker can flip bits and the receiver will accept the result.
- Implementing raw RSA or skipping OAEP/PSS padding checks, which enables chosen-ciphertext and signature-forgery attacks.
- Mixing key sizes — an AES-256 payload under a 1024-bit RSA key gives 80-bit security overall, not 256.
- Comparing MACs with `==` instead of a constant-time comparison, leaking the tag through timing.
- Assuming "public key" implies "trusted": certificates and revocation still decide whether a key belongs to the claimed party.

## Sources

- NIST FIPS 197 — Advanced Encryption Standard (AES): https://nvlpubs.nist.gov/nistpubs/FIPS/NIST.FIPS.197-upd1.pdf
- RFC 5116 — An Interface and Algorithms for Authenticated Encryption: https://www.rfc-editor.org/rfc/rfc5116.html
- RFC 2104 — HMAC: Keyed-Hashing for Message Authentication: https://www.rfc-editor.org/rfc/rfc2104.html
- RFC 8017 — PKCS #1: RSA Cryptography Specifications Version 2.2: https://www.rfc-editor.org/rfc/rfc8017.html
- RFC 7748 — Elliptic Curves for Security: https://www.rfc-editor.org/rfc/rfc7748.html
- RFC 9180 — Hybrid Public Key Encryption: https://www.rfc-editor.org/rfc/rfc9180.html
- NIST SP 800-57 Part 1 Rev. 5 — Recommendation for Key Management, Part 1: https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-57pt1r5.pdf
- NIST FIPS 203 — Module-Lattice-Based Key-Encapsulation Mechanism Standard: https://nvlpubs.nist.gov/nistpubs/FIPS/NIST.FIPS.203.pdf
