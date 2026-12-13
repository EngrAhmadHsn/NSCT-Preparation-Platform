# Basic System Hardening

Hardening is the reduction of a system's attack surface: removing or disabling what is not required, restricting what remains, and making misuse detectable. It follows the **least-privilege** principle — every user, process and service gets the minimum access it needs — and **defence in depth**, so a single failure does not expose the whole host. NIST SP 800-123 frames this for servers as a repeatable process of planning, securing, maintaining and monitoring, rather than a one-time checklist ([NIST SP 800-123, Guide to General Server Security](https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication800-123.pdf)).

## Mechanics

A baseline Linux/Windows server hardening pass should cover:

1. **Patch and minimise.** Apply vendor security updates and remove unused packages, services and accounts. A package that is not installed cannot be exploited.
2. **Identity and access.** Disable direct root/administrator login; require named accounts and `sudo`/`runas` for elevation. Enforce SSH key-based authentication, disable password and empty-password login, and restrict which users may connect ([sshd(8), OpenSSH](https://man7.org/linux/man-pages/man8/sshd.8.html)).
3. **Network exposure.** Enable a host firewall with a default-deny inbound policy, opening only required ports. Bind services to the required interfaces and use TLS for remote administration.
4. **Service configuration.** Run daemons under dedicated unprivileged accounts, disable anonymous access and directory listing, and set explicit file permissions on configuration and log directories.
5. **Logging and time.** Centralise logs, protect them from tampering, synchronise clocks (NTP/chrony), and retain enough history to investigate an incident.
6. **File integrity and malware defence.** Use package-manager verification and, where appropriate, file-integrity monitoring; enable platform security features such as SELinux/AppArmor in enforcing mode rather than disabling them.
7. **Backup and recovery.** Keep tested, offline or immutable backups so a hardened host can be restored after a failure.

```text
# /etc/ssh/sshd_config (hardened baseline)
PermitRootLogin no
PasswordAuthentication no
PermitEmptyPasswords no
PubkeyAuthentication yes
X11Forwarding no
AllowUsers deploy
```

## Pitfalls

- **Hardening without a baseline.** Changing settings without recording the original configuration makes rollback impossible and breaks incident comparison.
- **Disabling security features to "fix" an application.** Permissive SELinux or a disabled firewall is a common false fix; correct the policy instead.
- **Open management interfaces.** Exposing SSH, RDP, databases or web admin panels to the whole network is the most common avoidable exposure.
- **Forgetting patch cadence.** A hardened image drifts; updates must be scheduled, tested and deployed continuously.
- **No verification.** Hardening must be checked with a configuration audit and an authenticated vulnerability scan, not assumed from a checklist.

## Sources

- NIST SP 800-123, Guide to General Server Security — https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication800-123.pdf
- OpenSSH, `sshd(8)` manual — https://man7.org/linux/man-pages/man8/sshd.8.html