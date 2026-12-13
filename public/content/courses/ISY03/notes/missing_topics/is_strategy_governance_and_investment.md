# IS Strategy, Governance and Investment

**IS strategy** aligns information and technology choices with business goals; **IT governance** specifies decision rights and accountability for those choices; **investment appraisal** compares their lifetime costs and benefits. The problem is that technology spending is easy to count while benefits, risk and optionality are not. Without governance, each unit optimises locally and the organisation inherits duplicated platforms, fragile integrations and unmanaged risk [1].

## Alignment and governance mechanics

The strategic alignment logic links **business strategy** (scope, differentiation, partnerships), **organisational infrastructure** (structure, processes, skills) and **IS/IT strategy** (applications, data, infrastructure, sourcing). Alignment is dynamic: a cost-leadership strategy may prioritise standard processes and automation, while a differentiation strategy may prioritise experimentation and customer data. Translate strategy into a portfolio with explicit business capabilities and measurable outcomes, then review it as conditions change [1][2].

Governance assigns who can decide principles, architecture, investment, priorities and risk acceptance. COBIT provides governance/management objectives and distinguishes governance (evaluate, direct, monitor) from management (plan, build, run, monitor); ITIL supplies service-management practices. A practical structure is an executive investment board, architecture/security review, product/process owners and clear escalation for risk acceptance. Policies must be enforceable through funding, architecture standards and audit evidence, not just documents [2].

## Investment appraisal

**TCO** includes acquisition, implementation, integration, data migration, training, operations, support, upgrades, security and exit costs. **ROI** = (benefit - cost)/cost over a stated period. **Payback** is the time to recover the initial outlay. **NPV** discounts future net cash flows: `NPV = sum_t (B_t - C_t)/(1+r)^t`; accept a positive NPV at the chosen risk-adjusted rate, and test sensitivity because utilisation, adoption and benefit timing dominate many business cases [1].

## Worked example

A system costs 200k now and 40k/year to run for four years; expected annual benefit is 110k from year 1. Net annual flow = 70k; simple payback = 200/70 ≈ 2.86 years. At `r = 10%`, four-year NPV = -200 + 70 x 3.1699 ≈ +21.9k. If adoption reaches only half the benefit, annual net flow = 15k and NPV is negative (about -152k). The decision therefore depends on an adoption plan and benefit owner, not on the spreadsheet's precision.

## Common pitfalls

- Counting licence cost as TCO and omitting change, integration and exit.
- Treating projected benefits as guaranteed without a named owner and baseline.
- Governance by committee with no decision rights or funding consequence.
- Using one discount rate/precision to hide uncertainty; run sensitivity and stage gates.

## Sources

- [ISACA — COBIT governance framework](https://www.isaca.org/resources/cobit)
- [OpenStax — Introduction to Business](https://openstax.org/details/books/introduction-business)
- [NIST — Cybersecurity and risk governance resources](https://www.nist.gov/cyberframework)