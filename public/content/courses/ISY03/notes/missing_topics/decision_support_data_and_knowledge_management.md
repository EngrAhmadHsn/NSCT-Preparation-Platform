# Decision Support, Data and Knowledge Management

**Decision support systems (DSS)** help with semi-structured decisions by combining data, models and interactive analysis; **business intelligence (BI)** supplies reporting and exploration; **data governance** makes data trustworthy; **knowledge management (KM)** preserves and shares the expertise needed to interpret it. The problem is that a model without reliable data and context produces confident nonsense, while knowledge locked in individuals cannot scale [1].

## DSS and data mechanics

A DSS has three components: a **data/model store**, a **model/analysis engine**, and a **user interface** for scenario exploration. Model-driven DSS uses optimisation, simulation or forecasting; data-driven DSS uses warehouses/OLAP/mining; knowledge-driven DSS encodes rules or recommendations. A good DSS exposes assumptions, supports sensitivity analysis and leaves the accountable decision with a human. BI dashboards monitor known KPIs; they are not automatically DSS, because a chart does not supply a decision model [1][2].

Data governance assigns ownership/stewardship, definitions, quality rules, access and lifecycle. Quality dimensions include accuracy, completeness, consistency, timeliness, validity and uniqueness. **Master data management** creates authoritative records for customers, products and suppliers; **metadata** records meaning, lineage and permissible use. A warehouse integrates cleaned, historical, structured data for analysis; a lake stores raw/varied formats cheaply but needs cataloguing and governance to avoid becoming a swamp. Privacy and purpose limitation apply to both.

## Knowledge management

**Tacit knowledge** is experiential and hard to articulate; **explicit knowledge** is codified in documents, code and procedures. Socialisation, externalisation, combination and internalisation (the SECI cycle) describe conversion between them: mentoring and communities of practice, writing post-mortems and patterns, combining them into playbooks, and practising until the knowledge becomes skill. KM succeeds when contribution is part of work, retrieval is easy, and lessons change standards; a repository alone is not learning [2].

## Worked example

For demand planning, the warehouse supplies three years of sales with a documented calendar; the model forecasts a baseline; planners adjust for promotions; the DSS shows prediction intervals and the cost of stockout versus overstock. Governance resolves that "sales" means shipped, not ordered, units. After each cycle, forecast error and overrides are reviewed, and planners record why a promotion broke the pattern — converting individual judgement into reusable knowledge.

## Common pitfalls

- Optimising a model on inconsistent definitions of the same KPI.
- Treating dashboard availability as data quality or decision quality.
- Capturing documents without owners, review dates or reuse in workflow.
- Automating decisions without appeal, monitoring or accountability.

## Sources

- [OpenStax — Introduction to Business](https://openstax.org/details/books/introduction-business)
- [NIST — Data and risk-management resources](https://www.nist.gov/cyberframework)