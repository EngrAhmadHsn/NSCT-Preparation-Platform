# Network, Cloud, Mobile and Internet Forensics

Modern evidence is distributed across endpoints, networks, cloud control planes and online services. The forensic problem is correlation under different ownership, retention and legal regimes: no single image contains the whole event, and provider logs may disappear before preservation. The method remains the same — identify, preserve, acquire lawfully, normalise time, correlate and state limitations — but the collection points differ [1].

## Network forensics

Network evidence includes full packet captures (PCAP), NetFlow/IPFIX records, DNS/DHCP/VPN logs, proxy/firewall/IDS alerts and endpoint telemetry. PCAP gives payload and protocol detail but is storage-intensive and may be encrypted; flow data scales better for who-talked-to-whom and volume, but lacks content. Preserve original captures with sensor location, capture filter, drops and clock offset. Reconstruct sessions carefully: TCP retransmissions, NAT, DHCP lease times and time zones affect attribution. TLS metadata (SNI/certificate/JA3-style fingerprints where lawful) can support analysis without decryption; do not treat an IP address as a person [1][2].

## Cloud forensics

Cloud evidence includes control-plane audit logs, identity/provider logs, instance/disk snapshots, object-storage versions, load-balancer/VPC flow logs, container orchestration events and SaaS audit records. Under shared responsibility, the customer usually controls identity configuration, guest OS and data; the provider controls the underlying fabric. Preserve through provider APIs/export, snapshot with metadata, and record region, account/subscription, retention and legal process. Multi-tenancy means you cannot image the host; rely on provider attestations, available telemetry and contractual audit rights. Snapshots may be crash-consistent rather than application-consistent, and cross-border storage raises jurisdiction/privacy issues [2].

## Mobile, embedded and internet/social media

Mobile acquisition may be logical (backups/API-visible data), file-system, or physical where supported; each has different coverage of deleted data, keychains and app sandboxes. Record model, OS/build, lock state, battery and radio isolation approach; NIST SP 800-101 warns that no single method recovers everything and that interaction can change evidence. Embedded/IoT evidence includes companion apps, cloud accounts, vehicle/head-unit and wearable data. For web/social media, preserve public pages with URL, UTC time, full-page capture, source/HTML and hashes; platform records normally require legal process. Username, timestamp and profile photo are leads, not identity proof [1].

## Common pitfalls

- Assuming provider logs are retained by default or are complete.
- Correlating logs with unsynchronised clocks and no recorded offsets.
- Treating a cloud snapshot as a bit-for-bit physical disk.
- Rooting/jailbreaking a phone before documenting the change and authority.
- Publishing screenshots without source preservation or context.

## Sources

- [NIST SP 800-86](https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication800-86.pdf)
- [NIST SP 800-101 Rev. 1, Mobile Device Forensics](https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication800-101r1.pdf)
- [Wireshark documentation](https://www.wireshark.org/docs/)