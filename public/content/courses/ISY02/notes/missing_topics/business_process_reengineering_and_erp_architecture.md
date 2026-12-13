# Business Process Reengineering and ERP Architecture

**Business process reengineering (BPR)** is the fundamental rethinking and radical redesign of an end-to-end process to achieve step-change improvements in cost, quality, service and speed. It differs from continuous improvement, which optimises an existing process incrementally. ERP supplies standard, integrated processes, so the key design decision is how far to adapt the organisation to the standard process versus adapting the software [1].

## Reengineering mechanics

Start with the customer outcome and map the **AS-IS** process across departments, including hand-offs, duplicate entry, waiting and controls. Identify root causes rather than automating waste. Design the **TO-BE** process using ERP best-practice flows, then perform a **fit-gap analysis**: "fit" means the standard configuration supports the requirement; "gap" means a justified extension, process change or, rarely, custom code. Document each gap's owner, cost and upgrade impact. Typical targets are order-to-cash, procure-to-pay, plan-to-produce and hire-to-retire, because they cross functional silos [1][2].

BPR is high risk when it ignores people and controls. A redesigned process needs segregation of duties, exception handling, measurable service levels and a migration plan, not only a happy-path diagram.

## ERP architecture

A conventional ERP uses three logical tiers:

1. **Presentation:** browser/desktop clients, role-based screens and portals.
2. **Application:** business logic, workflow, validation, authorisation and integration services.
3. **Database:** the shared transactional store, with reporting/warehouse copies for analytics.

On-premises deployment gives maximum infrastructure control; cloud/SaaS trades that for vendor-managed upgrades and subscription economics, with differences in extensibility, data residency and release cadence. Integration uses APIs, message queues, IDoc/EDI-style documents, ETL or middleware/iPaaS. Master-data governance defines the system of record for customers, suppliers, materials and employees; data migration follows extract -> cleanse/deduplicate -> map -> transform -> trial load -> reconcile -> cutover [2].

## Worked example

An AS-IS purchase process emails spreadsheets to finance and re-keys the approved order into accounting. The TO-BE process uses a catalogue and purchase requisition in ERP, workflow approval by value, automatic PO creation, goods-receipt-driven commitment relief, and three-way invoice matching. Gaps: a local tax report and a supplier portal. The tax report is a configuration/localisation; the portal is an extension with an API. Both are documented before build, with reconciliation totals for opening balances and open POs at cutover.

## Common pitfalls

- "Paving the cow path": reproducing every legacy step in custom code.
- Treating fit-gap as a one-time workshop rather than a controlled baseline.
- Point-to-point integrations without ownership, monitoring or idempotency.
- Big-bang cutover without trial migrations, reconciliation and rollback criteria.

## Sources

- [IBM — Enterprise resource planning](https://www.ibm.com/think/topics/enterprise-resource-planning)
- [SAP Learning — implementation and process guidance](https://learning.sap.com/)
- [Odoo 17 documentation — configuration and applications](https://www.odoo.com/documentation/17.0/)