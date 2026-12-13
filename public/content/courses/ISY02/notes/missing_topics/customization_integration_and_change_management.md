# Customisation, Integration and Change Management

**Configuration** selects supported options (organisational units, tax rules, workflows, number ranges) without changing code; **customisation/extension** adds behaviour the standard does not provide. The design goal is a **clean core**: keep the ERP upgradeable while meeting legitimate local needs. **Change management** is the parallel discipline that moves people, roles and controls to the new process. ERP programmes fail as often from unmanaged organisational change as from technical defects [1].

## Customisation and integration mechanics

Evaluate each gap in order: (1) can the standard process meet the need with configuration? (2) can the business adopt the standard? (3) can an in-app/extension-layer feature meet it with stable APIs? (4) only then consider custom code. Record the decision, owner, cost and upgrade impact in the fit-gap register. Extensions should be modular, tested against vendor releases and isolated from core tables where the platform requires it. Avoid direct database writes, undocumented hooks and copies of standard logic that will not receive fixes [1][2].

Integration design defines the system of record, trigger, payload, protocol, security, error handling, retry/idempotency and monitoring. Master data governance assigns owners and validation rules for customers, suppliers, materials and employees; without it, duplicate vendors and inconsistent units of measure break cross-module postings. **Segregation of duties (SoD)** prevents toxic combinations: requester != approver, vendor master maintenance != payment run, developer != production approver. Role design and emergency access must be tested, not just documented.

## Change management mechanics

Identify stakeholder groups and impacts (task, system, skill, KPI, location). Build a sponsor coalition and a network of super-users. Communicate why the change is happening, what changes for each role and when; repeat through managers, not only email. Train on realistic role-based scenarios close to go-live, with sandbox practice and quick-reference material. Measure readiness: training completion/competency, data-quality thresholds, open defects, process-walkthrough success and support capacity. Resistance is information: it may reveal a real process gap, fear of surveillance, loss of status or prior failed projects. Address causes rather than labelling users [2].

## Worked example

A warehouse currently picks from paper. The new process uses barcode scanning and wave picking. Configuration covers warehouse bins and pick strategies; a small extension prints a customer-specific label through a supported API. SoD separates goods-issue posting from inventory adjustment. Training uses a simulated shift with short-pick, damaged-stock and returns scenarios. Readiness requires 95% task success in the simulation and no open critical defects; floorwalkers support the first two weeks.

## Common pitfalls

- Cloning legacy behaviour before asking whether the standard process is acceptable.
- Training only on screens, not on exceptions and controls.
- Treating communications as a one-way announcement.
- Giving broad super-user roles in production without expiry or logging.

## Sources

- [SAP Learning — clean core, extensibility and adoption](https://learning.sap.com/)
- [Odoo 17 documentation — configuration and customisation concepts](https://www.odoo.com/documentation/17.0/)
- [IBM — ERP integration and business value](https://www.ibm.com/think/topics/enterprise-resource-planning)