# ERP Selection and Implementation Life Cycle

ERP selection chooses the product and partner that best fit required capabilities at an acceptable **total cost of ownership (TCO)** and risk; implementation then turns that choice into a working organisation, not merely installed software. The problem is asymmetric information: vendors demonstrate strengths, while the buyer must expose process gaps, data quality, integration and change costs before contract lock-in [1].

## Selection mechanics

1. **Define scope and requirements.** Identify business units, countries, process volumes, regulatory needs, integrations, reporting and non-functional requirements (availability, performance, security, data residency). Prioritise requirements as mandatory/important/optional.
2. **RFP and scripted demos.** Give vendors the same scenarios and data so responses are comparable. Ask for fit/gap evidence, not slideware.
3. **Fit-gap and due diligence.** Score standard fit, localisation, extensibility, technology, partner capability, roadmap and references. Visit reference customers with similar scale/complexity.
4. **TCO/ROI.** Include licences/subscriptions, infrastructure, implementation, data migration, integrations, testing, training, backfill, support, upgrades and exit costs over 5-7 years. Benefits may be inventory reduction, faster close, fewer manual entries and better service; distinguish hard savings from strategic value [1][2].
5. **Contract and governance.** Define deliverables, acceptance criteria, SLAs, data ownership/portability, change control, key personnel and exit assistance.

## Implementation life cycle

A typical ASAP/SAP Activate-style sequence is **discover/prepare -> explore/blueprint -> realise/build and test -> deploy/cutover -> run/hypercare**. Preparation establishes governance, environments and the plan. Blueprinting confirms process design and fit-gap. Realisation configures, builds extensions, migrates trial data and executes unit, integration, authorisation, performance and user-acceptance tests. Cutover rehearses the final sequence: freeze changes, final extraction/load, opening balances and open transactions, reconciliation, go/no-go decision, and rollback criteria. Hypercare provides elevated support and daily defect triage before transition to steady-state support [2].

## Worked example

A mid-size manufacturer scores two vendors. Vendor A has 85% standard fit but weak local payroll; Vendor B has 78% fit and a proven localisation. TCO shows A is cheaper in licences but needs two extra integrations and a payroll bureau; weighted scoring includes implementation risk and reference checks, not licence price alone. The go-live gate requires zero critical defects, reconciled stock/GL, a successful payroll parallel run, trained super-users and a signed rollback plan.

## Common pitfalls

- Selecting on brand or licence discount while ignoring TCO and partner quality.
- Uncontrolled scope growth after blueprint sign-off.
- Treating UAT as training; users must test realistic exceptions with production-like data.
- Declaring success at technical go-live rather than at stable operations and realised benefits.

## Sources

- [SAP Learning — ERP and implementation learning](https://learning.sap.com/)
- [IBM — What is ERP?](https://www.ibm.com/think/topics/enterprise-resource-planning)
- [Oracle — ERP overview and adoption considerations](https://www.oracle.com/erp/what-is-erp/)