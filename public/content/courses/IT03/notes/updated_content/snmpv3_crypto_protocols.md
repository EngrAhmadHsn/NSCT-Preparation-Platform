# SNMPv3 Authentication and Privacy Protocols — Modern Replacements

SNMPv3's `authPriv` security level supports authentication and encryption, but the IT601 slide lists the original SNMPv3 options as **MD5 or SHA for authentication and DES for privacy**, presented as the current choices for a new deployment. Those primitives are no longer acceptable for new systems. HMAC-MD5 is not approved for new use, HMAC-SHA-1 is being phased out, and DES has a 56-bit key that is brute-forceable. NIST SP 800-131A Rev. 2 permits SHA-1 only in limited legacy contexts and disallows DES/3DES for applying cryptographic protection; AES is the replacement for confidentiality ([NIST SP 800-131A Rev. 2](https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-131Ar2.pdf)).

## Modern replacement

SNMPv3 separates the **authentication protocol** (which proves the message came from a valid user and was not altered) from the **privacy protocol** (which encrypts the payload). The modern selection is:

- **Authentication:** HMAC-SHA-2 (SHA-256/384/512) as specified in RFC 7860, which obsoletes the earlier HMAC-SHA-2 definitions; SHA-1 remains only for interoperability with older devices ([RFC 7860](https://www.rfc-editor.org/rfc/rfc7860.html)).
- **Privacy:** AES in CFB mode, with 128-bit AES defined in RFC 3826; 192/256-bit variants are defined in RFC 8784 and should be used where both manager and agent support them ([RFC 3826](https://www.rfc-editor.org/rfc/rfc3826.html)).

The USM user model and key-localization mechanism are unchanged: the user's authentication passphrase is converted into a localized key for the authoritative engine, so the passphrase itself is never sent on the wire ([RFC 3414, User-based Security Model](https://www.rfc-editor.org/rfc/rfc3414.html)).

```text
# net-snmp style agent configuration
createUser monitor SHA-256 "<auth-pass>" AES "<priv-pass>"
rouser monitor priv
```

For a new deployment, choose `authPriv` with SHA-256 or SHA-512 and AES-256 where supported, restrict the user to the required MIB view, and keep SNMPv1/v2c community strings off production networks — their community string is a shared cleartext password.

**VU exam vs. modern practice:** for the IT601 exam, reproduce the three security levels and their protocol names (MD5/SHA and DES). In production, configure `authPriv` with HMAC-SHA-2 and AES; MD5, SHA-1 and DES appear only in compatibility notes.

## Pitfalls

- **Treating `authNoPriv` as secure enough.** Authentication without privacy leaves management data — including configuration values — readable on the path.
- **Reusing SNMPv1/v2c community strings as SNMPv3 passphrases.** They have different trust models and should not share secrets.
- **Forgetting that key localization requires the engine ID.** Cloning a user entry without re-localizing the key breaks authentication.
- **Assuming all devices support AES-256.** Older agents may only support AES-128 or DES; isolate them and plan replacement rather than weakening the whole management domain.

## Sources

- NIST SP 800-131A Rev. 2, Transitioning the Use of Cryptographic Algorithms and Key Lengths — https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-131Ar2.pdf
- RFC 7860, HMAC-SHA-2 Authentication Protocols in USM for SNMPv3 — https://www.rfc-editor.org/rfc/rfc7860.html
- RFC 3826, The Advanced Encryption Standard (AES) Cipher Algorithm in the SNMP USM — https://www.rfc-editor.org/rfc/rfc3826.html
- RFC 3414, User-based Security Model (USM) for SNMPv3 — https://www.rfc-editor.org/rfc/rfc3414.html