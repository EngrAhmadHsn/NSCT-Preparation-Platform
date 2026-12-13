# Latest Trends in Computer Networks

## Definition and the problem it solves

The VU handout ends at IPv4, NAT, ATM and distance-vector/link-state routing — a stack designed for a fixed, trusted, host-to-host Internet. Modern networks must serve mobile, multi-homed, cloud-hosted and untrusted clients, so four shifts have re-shaped the architecture: user-space transport (QUIC/HTTP/3), programmable forwarding (SDN/NFV), zero-trust access, and IPv6-only operation. Each exists to solve a concrete failure of the older design rather than to add features.

## Mechanics

**QUIC and HTTP/3.** QUIC (RFC 9000) is a transport protocol running over UDP that integrates TLS 1.3 into its own handshake, so a new connection costs 1 RTT and a resumed one 0 RTT. It multiplexes independent streams inside one connection: a lost packet stalls only its own stream, eliminating the transport-level head-of-line blocking that TCP imposes on HTTP/2. Connection identity is a 64-bit connection ID rather than a 4-tuple, so a client can move from Wi-Fi to cellular without dropping the session. HTTP/3 (RFC 9114) is HTTP semantics carried on QUIC streams. QUIC also requires congestion control and loss recovery that are defined separately, and it deliberately cannot be accelerated by legacy middleboxes that assume TCP.

**SDN and NFV.** RFC 7426 describes software-defined networking as a layered model in which a control layer computes forwarding state and a data (forwarding) layer applies it, with an application layer expressing policy. The forwarding plane keeps a simple match-action table, so behaviour changes are software updates rather than per-box reconfiguration; network functions (firewall, load balancer, NAT) then become virtual appliances that can be chained and scaled elastically.

**Zero trust.** NIST SP 800-207 replaces the perimeter model with per-request authorisation: no implicit trust from network location, every request authenticated and authorised against policy, and the control plane and data plane separated so the policy decision point can enforce continuously. Tunnels become per-session and short-lived.

**IPv6-only.** RFC 8200 defines a 128-bit address space, fixed 40-byte header with extension headers, no broadcast (multicast and anycast only), and no header checksum. Because IPv4 exhaustion is permanent, operators increasingly run IPv6-only cores and use translation only at the edge.

## Minimal example

QUIC connection migration, contrasted with TCP:

```
TCP : 4-tuple (10.0.0.7:51934 -> 203.0.113.5:443)  -- Wi-Fi to cellular changes source IP
       => new connection, new handshake, in-flight data lost
QUIC : connection ID 0x9f3a...                      -- source IP/port may change freely
       => same connection continues, streams unaffected
```

## Common pitfalls

- Treating QUIC as "UDP plus TLS": it is a full transport with its own flow control, loss recovery and stream state, and its security model is not optional.
- Assuming SDN means a central controller with no reliability requirements — a split control/data plane needs a consistent, survivable state channel, otherwise a controller outage blackholes traffic.
- Reading zero trust as a product: it is an architecture (policy decision point, policy enforcement point, continuous evaluation) that fails if legacy implicit-trust paths remain.
- Believing IPv6 alone fixes security; RFC 8200 removed the mandatory-IPsec requirement, so IPv6 deployment does not imply encryption or filtering.
- Measuring migration progress by "dual-stack enabled" rather than by whether IPv4 can actually be retired.

## Sources

- RFC 9000 — QUIC: A UDP-Based Multiplexed and Secure Transport: https://www.rfc-editor.org/rfc/rfc9000.html
- RFC 9114 — HTTP/3: https://www.rfc-editor.org/rfc/rfc9114.html
- RFC 7426 — Software-Defined Networking (SDN): Layers and Architecture Terminology: https://www.rfc-editor.org/rfc/rfc7426.html
- NIST SP 800-207 — Zero Trust Architecture: https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-207.pdf
- RFC 8200 — Internet Protocol, Version 6 (IPv6) Specification: https://www.rfc-editor.org/rfc/rfc8200.html
