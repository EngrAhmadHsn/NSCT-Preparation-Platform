# Subnetting (IPv4 Subnet Addressing, VLSM and Aggregation)

## Definition and the problem it solves

Subnetting splits one contiguous IPv4 prefix into several smaller prefixes by moving the boundary between the network part and the host part to an arbitrary bit position. The original classful scheme (RFC 791) offered only /8, /16 and /24 blocks, so an organisation needing 300 hosts had to take a whole /16 and waste ~65,000 addresses; conversely two sites could not share one address block with a common routing entry. Subnetting (RFC 950) fixed the first problem by borrowing host bits inside a single assigned network number; classless routing / CIDR (RFC 4632) fixed the second by letting prefixes be of any length and letting routers aggregate them, which is what stopped the IPv4 routing table from growing without bound.

## Mechanics

Every address is stored as a pair `(A, M)` — the 32-bit address and a 32-bit mask. The prefix is `A AND M`; the host part is `A AND NOT M`. Masks are written as a prefix length `/n` (n leading 1 bits), equivalent to dotted decimal (RFC 4632).

Invariants and bounds for a prefix of length `n`:

- Mask = `n` ones then `32-n` zeros; prefix length must satisfy `0 <= n <= 32`.
- Block size (addresses per subnet) = `2^(32-n)`.
- Usable host addresses = `2^(32-n) - 2` — the all-zero host part is the network address and the all-one host part is the directed broadcast (RFC 4632).
- `/31` is a special case: RFC 3021 permits it on point-to-point links, giving 2 usable addresses and no broadcast; `/32` is a single host route.
- With `s` bits borrowed from the host part, the number of equal subnets is `2^s` (classic subnetting reserves the all-zero and all-one subnets, giving `2^s - 2`).
- Network address of a subnet = address with the host bits cleared; broadcast = host bits set. A prefix boundary can only fall on a multiple of the block size — `192.168.10.64/26` is valid, `192.168.10.100/26` is not.

Variable-length subnet masking (VLSM) assigns different `/n` values inside one block, so subnets are sized to demand instead of being uniform. The rule is to allocate the largest subnet first and always align each new prefix on a multiple of its own block size; otherwise prefixes overlap. Routers aggregate adjacent prefixes into a shorter prefix when the shorter prefix's host bits are all zero for the whole covered range (RFC 4632), which is why summarisation requires a contiguous, aligned allocation plan.

## Worked example

Allocate four /26 subnets from `192.168.10.0/24` (`n=26`, block size `2^6 = 64`, usable hosts `64-2 = 62`):

| Subnet | Network | First host | Last host | Broadcast |
|---|---|---|---|---|
| 1 | 192.168.10.0/26 | .1 | .62 | .63 |
| 2 | 192.168.10.64/26 | .65 | .126 | .127 |
| 3 | 192.168.10.128/26 | .129 | .190 | .191 |
| 4 | 192.168.10.192/26 | .193 | .254 | .255 |

Verification by mask arithmetic: `M = 255.255.255.192`. For `D = 192.168.10.130`, `D AND M` zeroes the last six bits (130 = `10000010` → `10000000` = 128), so the packet belongs to subnet 3; setting those six bits gives the broadcast `192.168.10.191`.

## Common pitfalls

- Confusing the mask with the wildcard: routing protocols such as OSPF use inverse masks, and writing `255.255.255.192` in a wildcard field silently selects the wrong range.
- Assuming `/31` needs a broadcast or that it has zero usable addresses — RFC 3021 makes both assumptions wrong on point-to-point links.
- Sizing by host count without headroom, then discovering no aligned block remains for the next subnet; the alignment constraint, not the count, is what runs out first.
- Summarising prefixes that are not contiguous or not aligned, producing a route that also claims addresses owned by a different site.

## Sources

- RFC 950 — Internet Standard Subnetting Procedure: https://www.rfc-editor.org/rfc/rfc950.html
- RFC 4632 — CIDR: The Internet Address Assignment Plan and Aggregation Strategy: https://www.rfc-editor.org/rfc/rfc4632.html
- RFC 3021 — Using 31-Bit Prefixes on IPv4 Point-to-Point Links: https://www.rfc-editor.org/rfc/rfc3021.html
