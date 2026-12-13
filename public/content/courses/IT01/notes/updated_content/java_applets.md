# Java Applets and JDK 1.4-Era Web Client Guidance Are Removed

CS506 does not merely name old Java versions in passing: Lecture 20 teaches an applet lifecycle, tells students to use `<applet>` in a web page, and states that “most modern browsers support Java 1.4” with an appropriate plug-in, with `appletviewer` offered for local execution. That guidance depends on a browser plug-in model that no longer exists in mainstream browsers. JEP 289 deprecated the Applet API in **JDK 9** because browser vendors were removing Java plug-in support; JEP 398 deprecated it **for removal in JDK 17**; JEP 504 removes the Applet API in **JDK 26** ([JEP 289](https://openjdk.org/jeps/289); [JEP 398](https://openjdk.org/jeps/398); [JEP 504](https://openjdk.org/jeps/504)). The practical replacement is browser-native HTML/CSS/JavaScript (or a framework compiled to those technologies), with server-side Java retained behind HTTP APIs rather than downloaded as a browser plug-in.

Before/after:

```html
<!-- Obsolete handout approach: requires a browser Java plug-in -->
<applet code="HelloApplet.class" width="300" height="100"></applet>
```

```html
<!-- Modern client: no plug-in; behaviour is ordinary web code -->
<p id="message">Hello</p>
<script>
  document.getElementById('message').textContent =
    `Rendered at ${new Date().toLocaleTimeString()}`;
</script>
```

For a legacy desktop Java application, package an installable application instead of reviving applets. For server-side CS506 material, servlet/JSP concepts remain useful, but use a supported JDK and container. The Java 1.4/Java 5-era applet and Tomcat 5.5 examples are not a current deployment baseline.

The distinction matters because an applet was not ordinary Java running on the server. It required a JVM on the client, a browser plug-in bridge, an HTML embedding element, and a sandbox/permissions model. Modern browsers deliberately do not provide that extension point. Porting therefore changes the deployment boundary: presentation and event handling move to HTML/CSS/JavaScript, while Java business logic, if retained, stays on a server and is reached through HTTP/JSON or another supported API. Recompiling an old `JApplet` with a newer JDK is not a migration, and running `appletviewer` does not make the result a web application.

For exam preparation, recognise the lifecycle callback order as a historical model: `init()` once after loading, `start()` when activated, `stop()` when deactivated, and `destroy()` before reclamation. Do not confuse this with servlet lifecycle or browser page lifecycle.

**VU exam vs. modern practice:** Understand applet lifecycle (`init`, `start`, `stop`, `destroy`) only if required by the handout-based exam; never present applets as a viable modern browser deployment technique.

## Sources
- [OpenJDK JEP 289 — Deprecate the Applet API (JDK 9)](https://openjdk.org/jeps/289)
- [OpenJDK JEP 398 — Deprecate the Applet API for Removal (JDK 17)](https://openjdk.org/jeps/398)
- [OpenJDK JEP 504 — Remove the Applet API (JDK 26)](https://openjdk.org/jeps/504)