# Security Models: BLP, Clark–Wilson, and Trusted Computing

A **security model** is a formal or semi-formal statement of the rules a system must enforce to preserve a security property. Models solve the ambiguity problem: "authorised users only" cannot be built or verified until access, information flow, and integrity are expressed precisely. **Trusted computing** supplies hardware roots that let a platform prove what software it is running; it complements, but does not replace, these access/integrity models.

## Bell–LaPadula (BLP): confidentiality

BLP models **mandatory access control** with security labels. Subjects have clearances; objects have classifications, each a pair `(level, compartment set)`. Two core rules [1]:

- **Simple security property ("no read up")**: a subject may read an object only if the subject's clearance *dominates* the object's classification (level ≥ and compartments ⊇).
- **\*-property / star property ("no write down")**: a subject may write an object only if the object's classification dominates the subject's clearance.

Together these prevent a process that has read SECRET data from copying it into an UNCLASSIFIED object, i.e., they constrain **information flow**, not merely direct reads. BLP also permits a discretionary access matrix layered on top. BLP is a *confidentiality* model: it says nothing about integrity, and strict no-write-down can impede legitimate declassification, which requires a trusted subject or a separately modelled downgrade path.

## Clark–Wilson: commercial integrity

Clark–Wilson argues that commercial integrity is about preventing **unauthorised or improper modification** and preserving well-formed transactions. Its key constructs are:

- **CDI/UDI** — constrained and unconstrained data items.
- **IVP** — integrity verification procedures that check CDIs are valid.
- **TP** — transformation procedures, the only programs allowed to modify CDIs, and each TP must move the system from one valid state to another.
- **Access triple** `(user, TP, CDI-set)`: users are not granted arbitrary write access; they may execute a certified TP on a specified data set. This enforces **separation of duty** (the person who creates a payment cannot also approve it) and the **well-formed transaction** requirement.

Enforcement rules require authentication, TP certification, and logging; the certification relation ("TP is valid on this CDI set") is the heart of the model. Clark–Wilson therefore addresses fraud and error in business processes that BLP does not [2].

## Trusted computing

The Trusted Computing Group defines a **Trusted Platform Module (TPM)**: a tamper-resistant hardware/firmware component providing protected key generation/storage, random-number generation, **Platform Configuration Registers (PCRs)**, and cryptographic reporting. During **measured boot**, each boot component hashes the next into a PCR; values cannot be reset by software, only extended: `PCR_new = Hash(PCR_old || measurement)`. **Remote attestation** lets a verifier check a signed quote of PCRs against expected "known-good" measurements; **sealing** encrypts data so it can be released only when PCRs match a policy. This gives platform integrity evidence and supports disk-encryption key release, but it does not prove the running application is bug-free, and it shifts trust to measurement roots, update processes, and attestation verification [3][4].

## Minimal example

For a payroll database: BLP-style labels stop a clerk with CONFIDENTIAL clearance from reading SECRET strategy data and from writing SECRET results to a public share. Clark–Wilson triples permit `(clerk, EnterTimesheet, {timesheets})` and `(manager, ApprovePayroll, {payroll})`, with ApprovePayroll certified only for managers; the clerk cannot invoke ApprovePayroll. Measured boot plus TPM sealing releases the payroll DB key only on an approved OS image.

## Pitfalls

- Using BLP as an integrity model; its no-write-down rule is not a business-integrity policy.
- Granting users direct table writes instead of certified TPs, destroying the access-triple guarantee.
- Treating a successful TPM attestation as proof of application security; it attests measured boot state only.

## Sources

[1] MIT OpenCourseWare, *Computer Systems Security* (security models and BLP/information-flow material): https://ocw.mit.edu/courses/6-858-computer-systems-security-fall-2014/
[2] MIT 6.858 course site (security models, integrity, Clark–Wilson discussion): https://css.csail.mit.edu/6.858/2022/
[3] Trusted Computing Group, *TPM 2.0 Library/Main Specification*: https://trustedcomputinggroup.org/resource/tpm-main-specification/
[4] Microsoft, *Trusted Platform Module fundamentals* (PCRs, measured boot, attestation, sealing): https://learn.microsoft.com/en-us/windows/security/hardware-security/tpm/tpm-fundamentals