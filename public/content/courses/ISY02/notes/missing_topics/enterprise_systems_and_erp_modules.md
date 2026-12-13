# Enterprise Systems and ERP Modules

An **enterprise resource planning (ERP) system** integrates an organisation's core transactions around a shared database and common process model. It solves the fragmentation problem: when sales, inventory, purchasing, production, HR and finance keep separate records, the same customer or item exists in several inconsistent versions and management cannot see an end-to-end process. ERP replaces these silos with one authoritative transaction, so a business event updates operational and financial views together [1].

## Evolution and architecture

The lineage runs from **MRP** (material requirements planning: explode a bill of materials against demand and lead times), through **MRP II** (adding capacity, shop-floor and financial planning), to **ERP** (enterprise-wide integration of logistics and administration), and then **ERP II/extended ERP** (web, CRM, SCM, analytics and inter-enterprise collaboration). The architectural invariant is a common data model: business partners, materials/products, chart of accounts, organisational units and document flows are shared master data, not re-keyed between applications [1][2].

## Functional modules

- **Finance (FI/CO):** general ledger, accounts payable/receivable, asset accounting, cost centres, profit centres and controlling. Every logistics movement with value creates an accounting document.
- **Human capital management (HCM):** organisational structure, personnel administration, time, payroll and talent processes.
- **Materials management / procurement (MM):** purchase requisitions/orders, goods receipt, invoice verification and inventory valuation.
- **Sales and distribution (SD):** inquiries/orders, availability check, delivery, billing and credit management.
- **Production planning (PP):** demand management, MRP, routings/work centres, production orders and confirmations.
- **Supply chain management (SCM):** planning, procurement, manufacturing and logistics coordination across locations and partners.

Modules are configurable rather than independent products: the same material master drives the sales price, stock quantity, procurement lot size and accounting valuation.

## Worked process: procure-to-pay

A planner's MRP creates a purchase requisition; procurement converts it to a purchase order; goods receipt increases stock and posts a goods-receipt/inventory accounting entry; invoice verification checks the three-way match (PO, receipt, invoice); finance posts the vendor liability and payment clears it. A sales order can trigger the same chain through availability checking and delivery, ending in customer billing and receivables. The cross-module document flow is the audit trail [2].

## Common pitfalls

- Treating ERP as an IT installation instead of a process redesign with ownership and data governance.
- Migrating duplicate/unclean master data, which automates inconsistency.
- Excessive customisation that breaks upgrade paths and the integrated standard process.
- Ignoring segregation of duties (e.g., the same user creating a vendor and paying it).

## Sources

- [IBM — What is ERP?](https://www.ibm.com/think/topics/enterprise-resource-planning)
- [Oracle — What is ERP?](https://www.oracle.com/erp/what-is-erp/)
- [Odoo 17 documentation — applications and integrated business flows](https://www.odoo.com/documentation/17.0/)