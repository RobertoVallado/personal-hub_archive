---
title: "1.9 IPv6 addressing"
description: Writing and shortening IPv6 addresses, address types, EUI-64, Neighbor Discovery, SLAAC and how to troubleshoot an IPv6 host.
---

# 1.9 IPv6 addressing

<div class="cp-meta"><span class="cp-tag cp-tag--v2">v2.0 · 1.4</span><span class="cp-tag">Part 1</span></div>

!!! tip "Watch first: Jeremy's IT Lab"
    - [Day 31: IPv6 Part 1](https://www.youtube.com/watch?v=ZNuXyOXae5U) and the [Day 31 Lab](https://www.youtube.com/watch?v=BdsIahtrWIA)
    - [Day 32: IPv6 Part 2](https://www.youtube.com/watch?v=BrTMMOXFhDU) and the [Day 32 Lab](https://www.youtube.com/watch?v=Zfhpd7dl6QI)
    - [Day 33: IPv6 Part 3](https://www.youtube.com/watch?v=rwkHfsWQwy8) and the [Day 33 Lab](https://www.youtube.com/watch?v=WSBEVFANMmc)

Jeremy teaches IPv6 after routing, around Day 31. In the v2.0 outline it sits in domain 1 as topic 1.4, **troubleshoot IPv6 addressing**. Static IPv6 routes from Day 33 are covered with the other static routes in Part 3.

## Writing an IPv6 address

An IPv6 address is **128 bits**, written as eight groups of four hex digits separated by colons:

```text
2001:0db8:0000:0000:0a00:0000:0000:0001
```

Two rules shorten it:

1. **Drop leading zeros** in any group: `0db8` → `db8`, `0a00` → `a00`, `0000` → `0`.
2. Replace **one** run of consecutive all-zero groups with **`::`**. If there are two runs, shorten the longer one, or the first if they're equal. Using `::` twice would be ambiguous.

```text
2001:db8:0:0:a00:0:0:1   (rule 1)
2001:db8::a00:0:0:1      (rule 2: the first of two equal runs)
```

Trailing zeros are never dropped: `a00` stays `a00`. To expand an address, count the groups present and let `::` stand for however many are missing to make eight.

## Prefixes

IPv6 uses prefix lengths only, never dotted masks. A typical site gets a **/48** from its provider and gives every LAN a **/64**, which leaves 16 bits, or 65,536 possible /64s, for its own subnets. The rule is simple: **LANs are /64**. SLAAC and EUI-64 depend on it.

To find the prefix of `2001:db8:abcd:12:a:b:c:d/64`, keep the first four groups and zero the rest: `2001:db8:abcd:12::/64`.

## Address types

| Type | Prefix | Starts with | Notes |
|---|---|---|---|
| **Global unicast** | 2000::/3 | `2` or `3` | Publicly routable, like a public IPv4 address |
| **Unique local** | FC00::/7 | `fd` in practice | Private, not routed on the internet; FD00::/8 with a random 40-bit global ID |
| **Link-local** | FE80::/10 | `fe80` | Automatic on every IPv6 interface; never routed off the link. Used as the next hop by routing protocols and NDP |
| **Multicast** | FF00::/8 | `ff` | One-to-many. No broadcast exists in IPv6 |
| Anycast | (any unicast) | — | Same address on several devices; routing delivers to the nearest |
| Unspecified | `::` | — | "No address yet", as in a default route `::/0` |
| Loopback | `::1` | — | This host |

Multicast addresses you should recognise:

| Address | Group |
|---|---|
| `ff02::1` | All nodes on the link |
| `ff02::2` | All routers on the link |
| `ff02::5` / `ff02::6` | OSPFv3 routers / OSPFv3 DR and BDR |
| `ff02::1:ffxx:xxxx` | **Solicited-node**: `ff02::1:ff` + the last 24 bits of a unicast address |

The `ff02` scope is **link-local**. `ff05` is site-local and `ff0e` global.

## Configuring addresses on IOS

```text
R1(config)# ipv6 unicast-routing
R1(config)# interface g0/0
R1(config-if)# ipv6 address 2001:db8:0:1::1/64
R1(config-if)# no shutdown
R1(config-if)# interface g0/1
R1(config-if)# ipv6 address 2001:db8:0:2::/64 eui-64
R1(config-if)# do show ipv6 interface brief
GigabitEthernet0/0     [up/up]
    FE80::2E0:F7FF:FE12:3401
    2001:DB8:0:1::1
GigabitEthernet0/1     [up/up]
    FE80::2E0:F7FF:FE12:3402
    2001:DB8:0:2:2E0:F7FF:FE12:3402
```

- `ipv6 unicast-routing` is needed for the router to **forward** IPv6 and send Router Advertisements. Without it, the interfaces still have addresses.
- A link-local address appears automatically as soon as any IPv6 address is configured, or with `ipv6 enable`.
- `ipv6 address autoconfig` makes an interface a SLAAC client.

## EUI-64

EUI-64 builds a 64-bit interface ID from the 48-bit MAC address:

1. Split the MAC in half: `00E0.F712.3402` → `00E0F7` | `123402`.
2. Insert **`FFFE`** in the middle: `00E0F7FFFE123402`.
3. **Invert the 7th bit** (the U/L bit) of the first byte: `00` = `0000 0000` → `0000 0010` = `02`.

Result: `02E0:F7FF:FE12:3402`, shown above as `2E0:F7FF:FE12:3402`. Quick rule for step 3: in the second hex digit, flip the `2` bit. 0↔2, 1↔3, 4↔6, 5↔7, 8↔A, 9↔B, C↔E, D↔F.

## Neighbor Discovery

IPv6 has no ARP. **NDP** (Neighbor Discovery Protocol) uses ICMPv6 messages instead:

| Message | ICMPv6 type | Purpose |
|---|---|---|
| Router Solicitation (RS) | 133 | Host: "Any routers here?" (to `ff02::2`) |
| Router Advertisement (RA) | 134 | Router: "Here's the prefix and I'm a gateway" (to `ff02::1`, or in reply) |
| Neighbor Solicitation (NS) | 135 | "Who has this address?" (to the solicited-node multicast), the ARP request equivalent |
| Neighbor Advertisement (NA) | 136 | "That address is at this MAC", the ARP reply equivalent |

`show ipv6 neighbors` is the IOS equivalent of the ARP table.

**DAD** (Duplicate Address Detection): before using a new address, a host sends an NS for it. If anyone answers, the address is already taken.

### SLAAC

With **stateless address autoconfiguration**, a host builds its own global address: it learns the **/64 prefix** from an RA and generates the interface ID itself, with EUI-64 or randomly (which most operating systems do for privacy). The router's link-local address in the RA becomes the host's **default gateway**. DNS servers come from the RA or from stateless DHCPv6.

## Troubleshooting an IPv6 host

| Symptom | Check |
|---|---|
| Host has only a `fe80::` address | No RA arriving: is `ipv6 unicast-routing` on? Is the router interface up with a /64? |
| Host has a global address but can't leave the link | Default gateway (from the RA) missing; router lacks a route |
| Address doesn't match the router's prefix | Typo in a static address; prefix length isn't /64 |
| Gateway set to a global address on another link | It must be on-link; the router's link-local address is normal and correct |
| Works by address, not by name | DNS server not provided (RA option or DHCPv6) |

`ipconfig` (Windows), `ip -6 addr` (Linux), and `show ipv6 interface` on IOS show the addresses and joined multicast groups.

## The IPv6 header

The header is a fixed **40 bytes**, simpler than IPv4's: Version (6), Traffic Class, Flow Label, Payload Length, **Next Header** (equivalent to IPv4's Protocol), **Hop Limit** (equivalent to TTL), and the source and destination addresses. There is no header checksum, and routers never fragment; only the source host can.

## Summary

| Topic | Remember |
|---|---|
| Shortening | Drop leading zeros; one `::` for the longest zero run |
| LAN prefix | /64 |
| Global / unique local / link-local / multicast | 2000::/3 / FC00::/7 (fd) / FE80::/10 / FF00::/8 |
| EUI-64 | Split the MAC, insert FFFE, flip the 7th bit |
| NDP | RS 133, RA 134, NS 135, NA 136; replaces ARP |
| SLAAC | Prefix from the RA; host makes its own interface ID; gateway = router link-local |
| Router needs | `ipv6 unicast-routing` to route and send RAs |
| Header | 40 bytes; Next Header, Hop Limit; no checksum |

<div class="cp-quiz" data-quiz="1.9"></div>

<div class="cp-chapter-end" data-chapter="1.9"></div>
