# Security Frameworks and Compliance

A **security framework** is a structured model that relates business goals, architecture, controls, and governance so security decisions are traceable and repeatable. **Compliance** is the obligation to satisfy externally imposed requirements — laws, regulations, contracts, standards — and to produce evidence of that satisfaction. The problem solved: organisations otherwise implement isolated controls with no linkage to business risk, and confuse "being compliant" with "being secure".

## Architecture and governance frameworks

**Zachman Framework** is an enterprise-architecture ontology, not a security standard. It is a 6×6 matrix: rows are perspectives (planner/scope, owner/business model, designer/system model, builder/technology model, subcontractor/components, functioning enterprise) and columns are interrogatives — What (data), How (function), Where (network), Who (people), When (time), Why (motivation). Each cell is a distinct artefact type; the framework prescribes completeness and separation of concerns, not a process or a control list. Security uses it by ensuring, for example, that the "Why" column holds policy/risk objectives, the "Who" column holds roles and trust relationships, and the "What/How/Where" columns hold protected data, processes, and network zones at each abstraction level [1].

**COBIT** (ISACA) is a governance and management framework for enterprise I/T (EGIT). It separates **governance** (evaluate, direct, monitor — EDM) from **management** (plan/build/run/monitor domains — APO, BAI, DSS, MEA). COBIT 2019 defines 40 governance/management objectives with purpose, inputs/outputs, activities, and metrics, and explicitly supports tailoring through design factors (enterprise strategy, risk profile, threat landscape, compliance requirements, role of IT). Security-relevant objectives include APO13 (Managed Security), DSS05 (Managed Security Services), and MEA controls for conformance monitoring [2].

**SABSA** (Sherwood Applied Business Security Architecture) is a risk-driven security architecture method using the same layered logic as Zachman (contextual, conceptual, logical, physical, component, operational) and the same six questions, but every layer must be traceable to business requirements and risk. Its artefacts include the SABSA Matrix, business attributes profiling (a taxonomy linking "business" qualities such as "confidential" or "available" to measurable security attributes), and risk/mitigation mapping [3].

## Regulations, privacy, compliance

Privacy law governs **personal data** throughout its lifecycle. The EU General Data Protection Regulation (GDPR) establishes principles (lawfulness/fairness/transparency, purpose limitation, data minimisation, accuracy, storage limitation, integrity/confidentiality, accountability) and obligations such as a lawful basis for processing, data-subject rights, records of processing, data-protection impact assessments for high-risk processing, breach notification, and controls on cross-border transfers [4]. Privacy engineering translates these into data inventories, minimisation, retention schedules, access governance, and privacy-enhancing design.

Compliance mechanics: identify applicable obligations → map obligations to controls and owners → implement → collect evidence (policies, logs, approvals, test reports) → audit/assess → remediate gaps → monitor legal and system change. Frameworks such as NIST SP 800-53 and ISO/IEC 27001 provide control structures that can be *mapped* to legal duties, but certification is evidence of a management system, not immunity from breach or automatic legal compliance.

## Minimal example

A payment service maps GDPR "integrity and confidentiality" to SABSA logical-layer attributes (encrypted cardholder data, tokenisation), to COBIT APO13/DSS05 objectives for ownership and monitoring, and to Zachman cells for the data model and network zones. Evidence pack: data-flow inventory, retention rule, access review, encryption configuration, incident-notification runbook, and DPIA.

## Pitfalls

- Treating Zachman as a process or a security checklist; it is an ontology of architecture artefacts.
- Running COBIT as paperwork without metrics, ownership, and EDM feedback.
- "Compliance = security": passing an audit does not remove unknown threats or implementation flaws.

## Sources

[1] IBM, *The Zachman Framework* (matrix structure and perspectives): https://www.ibm.com/think/topics/zachman-framework?mhsrc=ibmsearch_a&mhq=zachman
[2] ISACA, *COBIT — governance of enterprise I/T*: https://www.isaca.org/resources/cobit
[3] SABSA, *Executive Summary*: https://sabsa.org/sabsa-executive-summary/
[4] European Commission, *Data protection in the EU* (GDPR principles and obligations): https://commission.europa.eu/law/law-topic/data-protection/data-protection-eu_en