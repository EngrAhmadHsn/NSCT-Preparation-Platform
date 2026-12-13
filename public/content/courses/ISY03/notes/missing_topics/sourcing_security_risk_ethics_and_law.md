# Sourcing, Security, Risk, Ethics and Law

**Sourcing** decides whether to provide IS capability internally, outsource it, or use cloud/partners; **security and risk management** protects information and services; **ethics and law** set the boundaries for acceptable use. The common problem is accountability: work and data can be delegated, but responsibility for harm cannot simply be outsourced [1].

## Sourcing mechanics

Insourcing retains control and internal learning but requires capital and skills. Outsourcing can add expertise, scale and variable cost, but introduces transaction costs, dependency and knowledge loss. Offshoring adds distance, jurisdiction and coordination considerations; cloud sourcing shifts operational responsibility according to IaaS/PaaS/SaaS and the shared-responsibility model. Evaluate strategic criticality, total cost, reversibility, data sensitivity, regulatory constraints, supplier viability and exit portability — not just unit price. A contract/SLA should define service levels, measurement, security/privacy duties, subprocessors, audit/evidence, incident notification, business continuity, data return/deletion and termination assistance [1][2].

## Security and risk mechanics

Risk is commonly assessed as **likelihood x impact**, using qualitative or quantitative scales, then treated by avoidance, reduction, transfer/sharing or acceptance. Controls are preventive, detective and corrective; defence in depth combines governance, asset inventory, identity/access management, secure configuration, encryption, logging, backups and incident response. The NIST Cybersecurity Framework organises outcomes as Govern, Identify, Protect, Detect, Respond and Recover; ISO/IEC 27001 specifies an information-security management system with risk assessment, controls, competence and continual improvement [2]. A risk register links asset/threat/vulnerability, existing controls, owner, treatment, residual risk and review date.

## Ethics, privacy and law

Legal duties vary by jurisdiction but commonly cover unauthorised access, data protection/privacy, intellectual property, electronic transactions/evidence, consumer protection and breach notification. Privacy principles include lawful/fair purpose, minimisation, accuracy, retention limits, security, transparency and individual rights. Ethics goes beyond compliance: consider consent quality, power asymmetry, algorithmic bias, employee monitoring proportionality, accessibility and downstream harm. Professional duties include competence, honesty, confidentiality, conflict-of-interest disclosure and refusing unsafe/illegal instructions [1].

## Worked example

A university considers offshore cloud hosting of student records. The risk assessment identifies unauthorised access, cross-border transfer, lock-in and outage. Treatment: data-processing terms, regional hosting where required, encryption with controlled keys, MFA/least privilege, audit logs, tested export in open formats, an exit plan and breach-notification exercises. Residual high risk is accepted by the accountable data owner, not by the project team alone.

## Common pitfalls

- Assuming the cloud provider is responsible for identity, configuration and data governance.
- Accepting residual risk without authority or review date.
- Treating an SLA credit as compensation for regulatory or reputational harm.
- Collecting data "because it may be useful" without purpose/retention limits.

## Sources

- [NIST Cybersecurity Framework](https://www.nist.gov/cyberframework)
- [ISACA — COBIT and IT governance](https://www.isaca.org/resources/cobit)
- [OpenStax — Introduction to Business](https://openstax.org/details/books/introduction-business)