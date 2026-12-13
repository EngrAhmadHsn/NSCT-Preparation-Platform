# Web Hosting and Deployment

Web hosting is the provision of an always-available server, storage, network address and related services for a website; deployment is the repeatable act of putting a known build into that environment and making it reachable. The handout’s “hosting” material is principally local execution of servlets/JSP in Tomcat 5.5.9 (`C:\jakarta-tomcat-5.5.9\webapps`, port 8080). That teaches a servlet container’s directory layout but not modern hosting choices, DNS, HTTPS, release automation or rollback ([MDN: what a web server is](https://developer.mozilla.org/en-US/docs/Learn_web_development/Howto/Web_mechanics/What_is_a_web_server)).

Mechanically, a request flows browser → DNS resolver → hosting endpoint → TLS termination → web/application server → optional database/object storage. Static hosting serves prebuilt HTML/CSS/JS/assets directly and can place them behind a CDN. Dynamic hosting runs application code (for example a supported Java runtime and Jakarta EE container, Node.js, PHP) and must manage processes, environment configuration and persistent state. A sound deployment pipeline is: pin dependencies; build once; run tests; produce an immutable artefact/container; supply secrets at runtime; run database migrations with a rollback/roll-forward plan; deploy to staging; perform a health check; switch traffic; and retain the previous release. HTTPS certificates, domain/DNS records, cache invalidation, backups, log retention and monitoring are part of deployment, not afterthoughts.

**Minimal static deployment example.** For a repository containing `index.html`, enable the repository’s Pages source, then deploy the same tested commit through the hosting provider’s CI action or publish command. GitHub Pages publishes static HTML, CSS and JavaScript from a repository; a custom domain is configured through DNS and HTTPS is enforced by the host ([GitHub Pages documentation](https://docs.github.com/en/pages)). The essential CI contract is:

```yaml
# Conceptual pipeline (provider-neutral)
steps:
  - checkout exact revision
  - install locked dependencies
  - run tests and static checks
  - build into dist/
  - upload dist/ as the release artifact
  - deploy artifact to staging, run health check
  - promote the SAME artifact to production
```

Do not rebuild between staging and production; otherwise the tested artefact is not the released artefact.

Common pitfalls:
- Treating `localhost:8080` or copying files into `webapps/` as the whole hosting model. It omits public DNS, TLS, runtime patching, scaling and recovery.
- Editing files directly on a production server. That creates configuration drift and no reliable rollback.
- Committing passwords, API keys or production `.env` files. Use the platform’s secret store and least-privilege credentials.
- Assuming a successful upload means success. Verify HTTP status, TLS, critical user journeys, logs and error rates after release.
- Storing uploaded data only on an ephemeral instance filesystem, or running an incompatible schema change without a recovery plan.

## Sources
- [MDN — What is a web server?](https://developer.mozilla.org/en-US/docs/Learn_web_development/Howto/Web_mechanics/What_is_a_web_server)
- [GitHub Docs — GitHub Pages](https://docs.github.com/en/pages)