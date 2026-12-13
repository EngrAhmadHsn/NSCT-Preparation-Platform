# API Use, Deployment Basics and Agile Teams

## Core idea

Modern software is assembled, not written from scratch: teams consume **APIs and frameworks**, package the result for **deployment**, and coordinate through **agile** practices. The common problem is managing change at boundaries - between your code and a library, between a release and its runtime environment, and between people. The goal is a repeatable path from a committed change to a running, observable service whose behaviour the team can reason about.

## API and framework use

An **API (Application Programming Interface)** is a contract: operations, data types, errors, and versioning rules a provider promises consumers. A good consumer depends on the contract, not the implementation. For HTTP APIs this means resource-oriented URLs, correct methods (GET safe/idempotent; PUT replaces; POST creates or triggers), standard status codes, explicit pagination, and machine-readable errors. Microsoft's REST guidance recommends consistent naming, versioning from the first release, and avoiding chatty interfaces that expose internal storage (https://learn.microsoft.com/en-us/azure/architecture/best-practices/api-design).

**Versioning** keeps provider improvements from breaking consumers. Semantic Versioning encodes compatibility in `MAJOR.MINOR.PATCH`: MAJOR for incompatible changes, MINOR for backward-compatible functionality, PATCH for backward-compatible fixes (https://semver.org/). Pin or lock dependencies, read changelogs, and wrap third-party calls behind a thin adapter so vendor changes touch one module. Adopt a framework's conventions (dependency injection, routing, ORM, test harness) rather than fighting them, while keeping domain logic independent where practical. Evaluate frameworks by maintenance, security response, documentation, licence, and fit - not popularity alone.

## Deployment basics

**Deployment** moves a built artefact into an environment users can reach. A typical path is development -> test/CI -> staging -> production, with the *same immutable artefact* promoted and only configuration changing. The Twelve-Factor App methodology expresses this as config separated from code, supplied through the environment, with stateless processes backed by attached services such as databases (https://12factor.net/).

A minimal pipeline builds once, tests, stores a versioned artefact, deploys, runs smoke/health checks, and supports **rollback**. Release strategies:

- **Rolling**: replace instances gradually; cheap, but old and new versions coexist briefly.
- **Blue-green**: run two environments and switch traffic; fast rollback, but double capacity during cutover.
- **Canary**: send a small traffic percentage to the new version and expand after metrics look healthy; limits blast radius but needs routing and monitoring.

**Continuous delivery** keeps the mainline always releasable and deployment repeatable and low-risk; the production release may still be a business decision (https://learn.microsoft.com/en-us/devops/deliver/what-is-continuous-delivery). Readiness includes logs, metrics, alerts, health endpoints, migration/rollback plans, and an owner. Secrets are injected at runtime, never baked into images or committed.

## Working in agile teams

Agile is a set of values and feedback loops: satisfy the customer through early and continuous delivery, welcome changing requirements, deliver working software frequently, and rely on collaboration and regular reflection (Agile Manifesto: https://agilemanifesto.org/). **Scrum** is one framework: a Product Owner orders the Product Backlog by value; Developers select Sprint work and own the Increment; the Scrum Master improves effectiveness. Events (Sprint, Sprint Planning, Daily Scrum, Sprint Review, Sprint Retrospective) create feedback points, and the Definition of Done makes "finished" objective - coded, reviewed, tested, integrated, documented, and potentially releasable (Scrum Guide: https://scrumguides.org/scrum-guide.html).

Effective teams keep work items small, make work visible, limit work in progress, review promptly, and use retrospectives to change one process at a time. Velocity is a planning aid, not a target to compare across teams. Daily stand-ups surface blockers; they are not status reports to management.

## Minimal worked example

A team adds a `/v1/orders` endpoint. The API contract is reviewed first, including 409 conflict and 422 validation responses. CI builds a container once, runs unit and integration tests, and tags it `orders:1.4.0`. Staging receives the image with staging config; smoke tests call `/health` and create a test order. Production receives the *same* image via a canary at 5% of traffic. When error rate and p95 latency remain normal for 15 minutes, traffic reaches 100%; otherwise the router shifts back to `1.3.2`. The Sprint Review demonstrates the endpoint to the Product Owner, and the retrospective records one improvement: add contract tests for the payment provider.

## Common pitfalls

- Rebuilding separately for each environment, so production does not run the artefact that was tested.
- Treating a framework's tutorial defaults (debug mode, embedded secrets, permissive CORS) as production configuration.
- "Big bang" releases with no rollback path; rollback must be rehearsed, including data migrations.
- Calling a process agile while requirements are fixed for a year and the team never demos working software.
- Comparing teams by velocity or story points, which encourages inflation rather than better outcomes.

## Sources

- Microsoft Azure Architecture Center, API design best practices: https://learn.microsoft.com/en-us/azure/architecture/best-practices/api-design
- Semantic Versioning 2.0.0: https://semver.org/
- The Twelve-Factor App: https://12factor.net/
- Microsoft, What is continuous delivery?: https://learn.microsoft.com/en-us/devops/deliver/what-is-continuous-delivery
- Manifesto for Agile Software Development: https://agilemanifesto.org/
- The Scrum Guide: https://scrumguides.org/scrum-guide.html