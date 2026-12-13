# Legal Protection and Software Assurance

**Legal protection** determines who may use, copy, modify, distribute, or exploit software and what remedies exist when obligations are breached; **software assurance** is the technical evidence that an artefact is what it claims to be and behaves within acceptable risk. They are complementary: a licence cannot stop a buffer overflow, and a signature cannot grant ownership. The engineering problem is to preserve both rights and verifiable integrity across a supply chain of employees, contractors, open-source components and distributors.

## Legal mechanisms

- **Copyright** protects original expression (source/object code, documentation, art), not the underlying idea or algorithm. It arises automatically on fixation in many jurisdictions; ownership and permitted use still depend on employment/contract terms.
- **Patents** can protect a novel, non-obvious technical invention for a limited term after registration; they require public disclosure and are territorial. Abstract ideas and mathematical methods as such are commonly excluded.
- **Trade secrets** protect confidential information that derives value from secrecy, provided reasonable measures (access control, NDAs, need-to-know) maintain it. Reverse engineering or independent discovery may defeat secrecy.
- **Licences/contracts** grant permissions and impose conditions. Proprietary licences restrict use/redistribution; open-source licences permit use, modification and sharing subject to conditions such as notice, source availability or copyleft. "Publicly downloadable" is not "public domain".
- **Liability, warranty, privacy and export rules** allocate responsibility for defects/data handling and may restrict distribution. Legal review is required for a specific product/jurisdiction; an SBOM supports licence-compliance review but is not itself legal advice.

## Assurance mechanics

Maintain an inventory of components and licences, prefer supported dependencies, and scan for known vulnerabilities and secrets. Produce an SBOM in a standard format (SPDX or CycloneDX) so downstream users can identify affected components [1]. Protect build systems, use reproducible or isolated builds where feasible, sign artefacts and record provenance: source revision, builder identity, dependencies, tests and approvals. Verify signatures and hashes at deployment, and keep an audit trail for exceptions and accepted risk. CISA describes an SBOM as a formal record of the components and supply-chain relationships in software [1].

## Worked example

A team ships a product using an open-source library. Legal review records the licence and notice obligations; engineering pins the version and generates an SBOM; CI runs tests, dependency and secret scans; the release pipeline signs the package and stores provenance; deployment verifies the signature. If a vulnerability is later disclosed, the SBOM identifies affected releases and customers receive an advisory and fixed version.

## Common pitfalls

- Copying code from a repository with no licence, or mixing incompatible licence obligations.
- Assuming an SBOM proves absence of vulnerabilities; it is inventory, not assurance by itself.
- Signing an artefact built on an untrusted, unpatched build agent.
- Publishing vulnerability details before users have a reasonable remediation path.
- Treating employee/contractor IP assignment as automatic without checking contracts.

## Sources

- [CISA — Software Bill of Materials](https://www.cisa.gov/sbom)
- [SPDX — Software Package Data Exchange](https://spdx.dev/)
- [Choose a License — licence comparison and Open Source Definition context](https://choosealicense.com/licenses/)