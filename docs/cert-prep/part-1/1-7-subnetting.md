---
title: "1.7 Subnetting"
description: Borrowing host bits, counting subnets and hosts, and the block-size method for finding the network, broadcast and host range fast.
---

# 1.7 Subnetting

<div class="cp-meta"><span class="cp-tag cp-tag--v2">v2.0 · 1.3</span><span class="cp-tag">Part 1</span></div>

!!! tip "Watch first: Jeremy's IT Lab"
    - [Day 13: Subnetting (Part 1)](https://www.youtube.com/watch?v=bQ8sdpGQu8c)
    - [Day 14: Subnetting (Part 2)](https://www.youtube.com/watch?v=IGhd-0di0Qo)

Subnetting turns up in almost every domain: reading routing tables, writing ACL wildcards, choosing OSPF network statements and spotting misconfigured hosts. The exam doesn't give you time to work it out in binary, so the goal of this chapter is a **method you can do in your head in under 15 seconds**. After reading, practise with the [subnetting trainer](../practice/subnetting.md) until it's automatic. The [subnetting reference](../reference/subnetting.md) has the full tables.

## Why subnet

A whole /16 is 65,534 hosts in one broadcast domain: far too big, and wasteful if a site has 40 devices. Subnetting **borrows host bits** to make the prefix longer, splitting one network into several smaller ones.

Take `192.168.1.0/24` and borrow 2 host bits:

| | Network bits | Borrowed (subnet) bits | Host bits |
|---|---|---|---|
| /24 → /26 | 24 | 2 | 6 |

- Number of subnets = 2<sup>borrowed</sup> = 2<sup>2</sup> = **4**
- Hosts per subnet = 2<sup>host bits</sup> − 2 = 2<sup>6</sup> − 2 = **62**

The four subnets are `.0`, `.64`, `.128` and `.192`, each `/26`.

## The block-size method

Every subnet of a given prefix starts at a multiple of the **block size**, so you can find any address's subnet without binary.

1. **Find the interesting octet**: the one where the mask is neither 255 nor 0.
2. **Block size** = 256 − the mask value in that octet.
3. **Network address**: the largest multiple of the block size that is ≤ the address's value in that octet. Octets to the left are copied; octets to the right become 0.
4. **Broadcast address**: the next network minus 1. Octets to the right become 255.
5. **Host range**: network + 1 to broadcast − 1.

### Example 1: 192.168.10.77/27

- /27 → mask `255.255.255.224`. Interesting octet: the 4th.
- Block size = 256 − 224 = **32**. Subnets start at 0, 32, 64, 96…
- 77 falls between 64 and 96 → network **192.168.10.64**
- Broadcast = 96 − 1 → **192.168.10.95**
- Hosts: **.65 – .94** (30 usable)

### Example 2: 172.16.77.200/20

- /20 → mask `255.255.240.0`. Interesting octet: the 3rd.
- Block size = 256 − 240 = **16**. Multiples: 0, 16, 32, 48, 64, 80…
- 77 is between 64 and 80 → network **172.16.64.0** (4th octet → 0)
- Broadcast: next network is 172.16.80.0, so **172.16.79.255**
- Hosts: **172.16.64.1 – 172.16.79.254** (4,094 usable)

### Example 3: 10.20.3.255/22. Is it a valid host address?

- /22 → mask `255.255.252.0`, block size **4** in the 3rd octet.
- 3 falls in the block 0–3 → network 10.20.0.0, broadcast **10.20.3.255**.
- So no: it is the broadcast address. An address ending in `.255` *can* be a valid host when the prefix is shorter than /24. Here it just happens not to be. Always work it out.

## Prefix ↔ mask ↔ block size

The fourth-octet prefixes are the ones you'll use most. The same mask values repeat in the third octet for /17–/24 and the second for /9–/16.

| Prefix | Mask (last octet) | Block | Usable hosts |
|---|---|---|---|
| /24 | 0 (255.255.255.0) | 256 | 254 |
| /25 | 128 | 128 | 126 |
| /26 | 192 | 64 | 62 |
| /27 | 224 | 32 | 30 |
| /28 | 240 | 16 | 14 |
| /29 | 248 | 8 | 6 |
| /30 | 252 | 4 | 2 |
| /31 | 254 | 2 | 2 (point-to-point only) |
| /32 | 255 | 1 | 1 (host route) |

## Working backwards from requirements

Questions also come the other way: *"Which mask gives at least 50 hosts per subnet?"*

- Find the smallest *h* where 2<sup>h</sup> − 2 ≥ 50 → *h* = 6 (62 hosts) → prefix = 32 − 6 = **/26**.
- *"At least 12 subnets from a /24?"* → smallest *s* where 2<sup>s</sup> ≥ 12 → *s* = 4 → **/28** (16 subnets of 14 hosts).

When a question asks for the mask that "maximises the number of subnets" while meeting a host count, choose the **longest** prefix that still fits the hosts.

## Point-to-point links: /30 and /31

A router-to-router link needs only two addresses. A **/30** gives exactly two usable hosts and wastes two (network and broadcast). A **/31** uses both of its addresses as hosts, which RFC 3021 allows on point-to-point links, and IOS accepts it with a warning on Ethernet.

## Summary

| Step | Rule |
|---|---|
| Subnets created | 2<sup>borrowed bits</sup> |
| Hosts per subnet | 2<sup>host bits</sup> − 2 |
| Block size | 256 − mask value in the interesting octet |
| Network | Largest multiple of the block ≤ the address octet |
| Broadcast | Next network − 1 |
| Hosts needed → prefix | Smallest *h* with 2<sup>h</sup> − 2 ≥ hosts; prefix = 32 − *h* |

<div class="cp-quiz" data-quiz="1.7"></div>

<div class="cp-chapter-end" data-chapter="1.7"></div>
