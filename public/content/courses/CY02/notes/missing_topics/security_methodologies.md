# Security Methodologies

A **security methodology** is a repeatable procedure for deciding what to protect, how it can be attacked, and which controls/tests to apply. The problem solved is coverage and prioritisation: unstructured "brainstorm the threats" sessions miss categories, over-focus on favourite bugs, and produce findings that cannot be compared. Different methodologies operate at different levels — system threat modelling, organisational risk, or operational security measurement.

## STRIDE and DREAD (Microsoft)

**STRIDE** is a mnemonic for threat categories applied to elements of a data-flow diagram (processes, data stores, data flows, external interactors):

- **S**poofing identity → violates authenticity; control: strong authentication.
- **T**ampering → violates integrity; control: integrity protection, validation.
- **R**epudiation → violates accountability; control: secure audit trails.
- **I**nformation disclosure → violates confidentiality; control: authorisation, encryption.
- **D**enial of service → violates availability; control: quotas, redundancy.
- **E**levation of privilege → violates authorisation; control: least privilege, sandboxing.

The method: draw the DFD, mark trust boundaries, enumerate threats per element/category, map each to existing controls, then mitigate/track residual risk [1]. STRIDE is systematic but its output quality depends on DFD accuracy.

**DREAD** ranks risk using five 1–10 factors: **D**amage potential, **R**eproducibility, **E**xploitability, **A**ffected users, **D**iscoverability. A common aggregate is the mean of the five scores. DREAD's value is forcing explicit comparison; its weakness is subjectivity and that "discoverability" can perversely lower scores for obscure flaws. Many teams now use likelihood × business impact or CVSS-plus-context instead, but DREAD remains useful as a teaching/prioritisation rubric [2].

## OCTAVE

The **Operationally Critical Threat, Asset, and Vulnerability Evaluation** (SEI/CERT) is an organisation-driven risk assessment. OCTAVE Allegro streamlines it into eight steps in four phases: establish drivers and scope/profile critical assets; identify the information-security risk environment (containers, threat scenarios); identify and analyse risks; select mitigation approaches. Its distinguishing feature is **workshops with operational staff** to capture how work is actually done, producing protection strategies and risk mitigations owned by the business, not a purely technical scan [3].

## OSSTMM

The **Open Source Security Testing Methodology Manual** (ISECOM) is an open methodology for measuring operational security through **channels** (physical, spectrum, communications/wireless, data networks, telecommunications) and testing **visibility, access, trust, controls**. It separates *security* from *safety/privacy*, requires tests to be quantifiable and repeatable, and defines **RAV (Risk Assessment Values)** so posture can be expressed numerically rather than as a list of anecdotes [4].

## Socratic methodology

In security engineering, the **Socratic method** uses disciplined questioning to expose assumptions: What asset is being protected? From whom? What happens if this control fails? Who can invoke this interface? What evidence would falsify the security claim? It is a requirements/design-elicitation technique, not a scoring model, and complements the structured methods above.

## Minimal procedure (combined)

For a web API: (1) Socratic questions to define assets and trust assumptions; (2) DFD + STRIDE per element; (3) rank findings with DREAD or likelihood×impact; (4) OCTAVE-style workshop to confirm operational reality and owners; (5) OSSTMM-style verification plan with repeatable tests and control gaps. Deliverable: a threat register linking threat → control → test → owner.

## Pitfalls

- Applying STRIDE to a component list instead of a data-flow diagram; threats live on flows and boundaries.
- Treating DREAD arithmetic as objective fact; calibrate and document scoring.
- Confusing OCTAVE (organisational risk) with a penetration test (technical exploitation).

## Sources

[1] Microsoft, *Threat Modeling Tool — threats (STRIDE categories)*: https://learn.microsoft.com/en-us/azure/security/develop/threat-modeling-tool-threats
[2] Microsoft, *Threat Modeling Tool* (STRIDE/DREAD): https://learn.microsoft.com/en-us/azure/security/develop/threat-modeling-tool
[3] Carnegie Mellon SEI, *OCTAVE Framework, Version 1.0*: https://insights.sei.cmu.edu/library/operationally-critical-threat-asset-and-vulnerability-evaluation-octave-framework-version-10/
[4] ISECOM, *Open Source Security Testing Methodology Manual (OSSTMM 3)*: https://www.isecom.org/OSSTMM.3.pdf