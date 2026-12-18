---
title: "1.6 IPv4 addressing and the IPv4 header"
description: Binary and dotted decimal, prefix lengths, network and broadcast addresses, address classes, private ranges, configuring interfaces and the IPv4 header fields.
---

# 1.6 IPv4 addressing and the IPv4 header

<div class="cp-meta"><span class="cp-tag cp-tag--v2">v2.0 · 1.3</span><span class="cp-tag">Part 1</span></div>

!!! tip "Watch first: Jeremy's IT Lab"
    - [Day 7: IPv4 Addressing (Part 1)](https://www.youtube.com/watch?v=3ROdsfEUuhs)
    - [Day 8: IPv4 Addressing (Part 2)](https://www.youtube.com/watch?v=FiAatRd84XI) and the [Day 8 Lab: Configuring IP Addresses](https://www.youtube.com/watch?v=e1jbvyMeS5I)
    - [Day 10: IPv4 Header](https://www.youtube.com/watch?v=aQB22y4liXA)

This is the groundwork for subnetting (1.7) and for troubleshooting addressing (1.8, v2.0 topic 1.3). You need to switch between binary and decimal comfortably, and know what the network and broadcast addresses are for any address and prefix.

## Binary in one table

An IPv4 address is **32 bits**, written as four 8-bit **octets** in decimal, for example `192.168.1.10`. Each bit in an octet has a fixed value:

| Bit | 128 | 64 | 32 | 16 | 8 | 4 | 2 | 1 |
|---|---|---|---|---|---|---|---|---|
| `192` | 1 | 1 | 0 | 0 | 0 | 0 | 0 | 0 |
| `168` | 1 | 0 | 1 | 0 | 1 | 0 | 0 | 0 |
| `10` | 0 | 0 | 0 | 0 | 1 | 0 | 1 | 0 |

**Decimal → binary:** go left to right; if the bit value fits into what's left, write 1 and subtract it, otherwise write 0. 168 = 128 + 32 + 8 → `10101000`.

**Binary → decimal:** add the values of the 1 bits.

The values you'll see constantly in masks are the sums from the left: **128, 192, 224, 240, 248, 252, 254, 255**. Learn them until they're automatic.

## Network part and host part

Every address is split into a **network** part, shared by everything on the same subnet, and a **host** part, unique to each device. The **prefix length** says how many bits are network bits: `/24` means the first 24.

The same thing written as a **subnet mask** has a 1 for each network bit: `/24` = `255.255.255.0`, `/16` = `255.255.0.0`, `/26` = `255.255.255.192`.

Two addresses in every subnet are reserved:

| Address | Host bits | Example for 192.168.1.0/24 |
|---|---|---|
| **Network address** | All 0 | `192.168.1.0` |
| **Broadcast address** | All 1 | `192.168.1.255` |
| Usable host range | Everything between | `192.168.1.1` – `192.168.1.254` |

Usable hosts = **2<sup>h</sup> − 2**, where *h* is the number of host bits. A /24 has 8 host bits, giving 256 − 2 = 254. The exceptions are **/31** (2 addresses, both usable on point-to-point links) and **/32** (a single host route).

## Address classes

Before CIDR, the first octet fixed the network size. The classes no longer drive routing, but the vocabulary and the first-octet ranges are still tested:

| Class | First octet | Leading bits | Default mask | Use |
|---|---|---|---|---|
| A | 1 – 126 | `0` | /8 | Unicast |
| B | 128 – 191 | `10` | /16 | Unicast |
| C | 192 – 223 | `110` | /24 | Unicast |
| D | 224 – 239 | `1110` | — | Multicast |
| E | 240 – 255 | `1111` | — | Reserved |

`127.0.0.0/8` is **loopback**: `127.0.0.1` always means "this host". That's why Class A stops at 126.

## Special ranges

| Range | Purpose |
|---|---|
| `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16` | **Private** (RFC 1918): free to use internally, not routed on the internet. NAT translates them (Part 4) |
| `127.0.0.0/8` | Loopback |
| `169.254.0.0/16` | **APIPA / link-local**: a host that failed to get a DHCP address gives itself one (chapter 1.12) |
| `255.255.255.255` | Limited broadcast: "everyone on this segment" |
| `0.0.0.0` | "This host" before it has an address, or "any network" in a default route |

`172.16.0.0/12` covers **172.16.0.0 to 172.31.255.255**, a range that is easy to get wrong. `172.32.1.1` is a public address.

## Configuring an interface

```text
R1(config)# interface gigabitethernet0/0
R1(config-if)# ip address 192.168.1.1 255.255.255.0
R1(config-if)# no shutdown
R1(config-if)# do show ip interface brief
Interface              IP-Address      OK? Method Status                Protocol
GigabitEthernet0/0     192.168.1.1     YES manual up                    up
GigabitEthernet0/1     unassigned      YES unset  administratively down down
```

IOS takes the mask in dotted decimal, not as a prefix length. It rejects the network or broadcast address as an interface address (`Bad mask` or `overlaps with` errors), and refuses an address that overlaps a subnet already configured on another interface.

## The IPv4 header

The header is **20 bytes** without options (up to 60 with them). You need the fields and what they're for:

| Field | Bits | Purpose |
|---|---|---|
| Version | 4 | `4` for IPv4 |
| IHL | 4 | Header length in 4-byte words: 5 (20 bytes) to 15 (60 bytes) |
| DSCP | 6 | QoS marking: which traffic class the packet belongs to |
| ECN | 2 | Congestion notification without dropping packets |
| Total Length | 16 | Header + data, in bytes; maximum 65,535 |
| Identification | 16 | Shared by all fragments of one original packet |
| Flags | 3 | Bit 1 **DF** (Don't Fragment), bit 2 **MF** (More Fragments) |
| Fragment Offset | 13 | Position of this fragment in the original packet |
| **TTL** | 8 | Decremented by 1 at each router; the packet is dropped at 0, which stops loops. `traceroute` relies on this |
| **Protocol** | 8 | What's inside: **1** ICMP, **6** TCP, **17** UDP, **89** OSPF |
| Header Checksum | 16 | Detects errors in the header only; recalculated at each hop because TTL changes |
| Source / Destination Address | 32 each | End-host addresses |
| Options | 0–320 | Rarely used |

## Summary

| Topic | Remember |
|---|---|
| Mask values | 128, 192, 224, 240, 248, 252, 254, 255 |
| Network / broadcast | Host bits all 0 / all 1 |
| Usable hosts | 2<sup>h</sup> − 2 (except /31 and /32) |
| Classes A/B/C | 1–126 / 128–191 / 192–223, default /8, /16, /24 |
| Private | 10/8, 172.16/12 (up to 172.31), 192.168/16 |
| APIPA | 169.254.0.0/16 |
| Header | 20–60 bytes; TTL stops loops; Protocol 1/6/17/89 = ICMP/TCP/UDP/OSPF |

<div class="cp-quiz" data-quiz="1.6"></div>

<div class="cp-chapter-end" data-chapter="1.6"></div>
