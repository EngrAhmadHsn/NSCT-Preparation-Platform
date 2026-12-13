# Tomcat 5.5 / J2SE 5 Deployment Instructions Are End-of-Life

The CS506 servlet and JSP chapters are not merely old; their toolchain instructions require obsolete software. Lecture 26 directs students to install `jakarta-tomcat-5.5.9.zip`, states that “J2SE 5.0 must be installed” for Tomcat 5.5.9, and sets `JAVA_HOME`/`CATALINA_HOME` to that local installation. Lecture 27 then uses `C:\jakarta-tomcat-5.5.9\webapps\myapp`. These directions depend on versions with no supported maintenance path.

Apache’s EOL notice says Tomcat 5.5 support ended **30 September 2012**: subsequent 5.5-only bugs would not be fixed and vulnerability reports would not be checked against that branch. Tomcat 5.5.36 is the archived final release ([Tomcat 5.5 EOL notice](https://tomcat.apache.org/tomcat-55-eol.html)). The supported branches are Tomcat 11.0.x (Java 17+), 10.1.x (Java 11+) and 9.0.x (Java 8+); 5.5.x, 6.0.x, 7.0.x, 8.0.x and 8.5.x are listed as unsupported/EOL ([Tomcat version matrix](https://tomcat.apache.org/whichversion.html)). Java 5 is not a current target runtime.

The namespace change also matters. Tomcat 9 implements Java EE 8 and is the last major line using the `javax.*` API namespace; Tomcat 10.1 implements Jakarta EE 10 with `jakarta.*` packages. Migrating old source therefore involves more than changing a version number ([Tomcat migration guide](https://tomcat.apache.org/migration.html)).

Before/after:

```text
Before:
  Install J2SE 5.0 + jakarta-tomcat-5.5.9
  Copy classes into C:\jakarta-tomcat-5.5.9\webapps\myapp\WEB-INF\classes
  Manual restart; HTTP only on localhost:8080

After:
  Use JDK 17+ and Tomcat 10.1.x/11.0.x (or Tomcat 9 for legacy javax.*)
  Build a versioned WAR with Maven/Gradle
  Configure secrets, HTTPS, logging and health checks externally
  Deploy the same tested artifact to staging, then production
  Keep the prior artifact for rollback
```

The servlet request/response model, `WEB-INF` protection and deployment-descriptor concepts remain relevant, but package names, dependency management, runtime security and deployment automation must be updated. The old workflow is also a weak security model: running an unpatched connector, deploying as an administrator, and treating a local manual restart as release management leaves no supported fix channel and no reliable audit trail. A modern build should pin Java/Tomcat/dependency versions, produce a repeatable WAR or container image, and record which artifact passed which tests. TLS, security headers, least-privilege service accounts, log management and patching are separate operational requirements that a successful copy into `webapps` does not satisfy.

**VU exam vs. modern practice:** For a VU practical based strictly on the old handout, recognise its Tomcat 5.5 directory layout and manual `webapps` deployment; for any real system, use a supported JDK/Tomcat with an automated, repeatable deployment and never expose an EOL server to the internet.

## Sources
- [Apache Tomcat — End of life for Apache Tomcat 5.5.x](https://tomcat.apache.org/tomcat-55-eol.html)
- [Apache Tomcat — Which version do I want?](https://tomcat.apache.org/whichversion.html)
- [Apache Tomcat — Migration Guide](https://tomcat.apache.org/migration.html)