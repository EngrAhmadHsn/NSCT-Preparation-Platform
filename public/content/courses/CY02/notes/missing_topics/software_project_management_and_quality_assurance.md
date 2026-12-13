# Software Project Management and Quality Assurance

**Software project management** plans, estimates, staffs, schedules, and controls the work that produces a software product. **Software quality assurance (SQA)** is the planned, systematic set of activities that gives confidence the process and product meet defined requirements. The problem solved: secure software cannot be delivered reliably by heroic effort alone; scope, time, cost, and quality must be managed as explicit engineering variables, and security defects are cheapest to remove when quality controls run throughout the lifecycle rather than at final testing.

## Time management mechanics

Project time management converts a work breakdown into a schedule and controls variance:

1. **Decompose scope** into work packages (WBS); identify activities, not just deliverables.
2. **Sequence activities** with dependencies (finish-to-start, start-to-start). The precedence network yields the **critical path**: the longest dependent path, which sets minimum duration; activities on it have zero total float.
3. **Estimate durations** using analogous, parametric, or three-point estimates. PERT expected time is `te = (O + 4M + P)/6`, with variance `((P − O)/6)²`; summing critical-path variances gives schedule risk.
4. **Resource-level and compress**: fast-tracking overlaps activities (adds rework risk); crashing adds resources (adds cost, and only helps tasks that are effort-divisible).
5. **Control**: compare planned vs. actual milestones, re-baseline only through change control, and track earned value — schedule variance `SV = EV − PV`, cost variance `CV = EV − AC`.

## Costing mechanics

Cost estimates include labour, tools/infrastructure, training, assurance, and lifecycle security work (threat modelling, reviews, penetration tests). A standard parametric approach is **COCOMO-style effort modelling**: `Effort = a × (KLOC)^b × Π(EM_i)`, where size is adjusted by cost drivers such as reliability, complexity, and analyst capability; duration is then derived from effort, not set independently. Estimates must state their uncertainty range and assumptions; a single-point "exact" estimate is a red flag. For security work, include cost of *controls and evidence*, not just feature code, and reserve contingency for vulnerability remediation found late.

## SQA mechanics

SQA is process-oriented and preventive. Core activities: define quality/process standards, plan reviews and audits, ensure configuration and change control, collect defect metrics, and verify that teams actually follow the defined process. CMMI-DEV frames these as process areas including Project Planning, Project Monitoring and Control, Process and Product Quality Assurance, Verification, and Validation; higher maturity means the process is measured and statistically/quantitatively improved, not merely documented [1]. A practical SQA loop is: **plan quality gates → perform reviews/tests → record defects → analyse root causes → correct process → verify closure**. Security extends SQA with abuse-case review, secure-coding conformance checks, vulnerability density/escape metrics, and independent security verification before acceptance.

## Worked mini-example

A 12 KLOC module is estimated at 40 person-months with a four-month critical path. Management adds a new reporting feature (scope change) and demands the same date. SQA response: raise a change request, re-estimate effort/schedule, identify which activities can be fast-tracked, and add review gates for the new code rather than silently cutting testing. If crashing adds two developers, expect communication overhead; do not assume linear speedup.

## Common pitfalls

- Confusing effort with elapsed time; adding people late can increase duration.
- Treating the critical path as static; after compression or delay, a different path may become critical.
- Counting only development cost and omitting assurance, deployment, maintenance, and incident remediation.
- "SQA = final testing" — inspection and process audits prevent defects; testing only detects some of them.

## Sources

[1] Carnegie Mellon SEI, *CMMI for Development, Version 1.3* (project management and process/product quality assurance process areas): https://insights.sei.cmu.edu/library/cmmi-for-development-version-13/
[2] MIT OpenCourseWare, *Software Engineering Concepts* (planning, organisation, and control of software projects): https://ocw.mit.edu/courses/16-355j-software-engineering-concepts-fall-2005/
[3] Microsoft Security Development Lifecycle (security activities integrated into project delivery): https://www.microsoft.com/en-us/securityengineering/sdl/