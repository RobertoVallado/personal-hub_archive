---
title: Subnetting reference
description: Prefix and mask tables, the block-size method, and the special IPv4 ranges.
---

# Subnetting reference

<div class="cp-print-bar cp-ui"><button type="button" class="cp-btn" onclick="window.print()">Print this page</button></div>

My own reference for the [subnetting trainer](../practice/subnetting.md). The goal is not to look things up during the exam. Use this page until you no longer need it.

## The block-size method

1. **Find the interesting octet**: the one where the mask is neither 255 nor 0. For `/20` it's the 3rd octet (mask 240).
2. **Block size = 256 − mask value** in that octet. 256 − 240 = **16**.
3. **List multiples of the block size** in that octet (0, 16, 32, 48, 64, 80 …) and find the one at or just below the address's value. That's the **network**.
4. **Broadcast = next network − 1.** Octets to the right of the interesting octet are 0 in the network and 255 in the broadcast.
5. **Usable hosts** are everything strictly between the two.

!!! example "Worked example: 172.16.77.200/20"
    Interesting octet: 3rd (mask 240) → block 16. 77 sits in the block starting at 64 (64–79).
    Network **172.16.64.0**, broadcast **172.16.79.255**, usable **172.16.64.1 – 172.16.79.254** (4,094 hosts).

## Prefix table

| Prefix | Mask | Block size | Usable hosts | Note |
|---|---|---|---|---|
| /8 | `255.0.0.0` | 1 in octet 1 | 16,777,214 |  |
| /9 | `255.128.0.0` | 128 in octet 2 | 8,388,606 |  |
| /10 | `255.192.0.0` | 64 in octet 2 | 4,194,302 |  |
| /11 | `255.224.0.0` | 32 in octet 2 | 2,097,150 |  |
| /12 | `255.240.0.0` | 16 in octet 2 | 1,048,574 |  |
| /13 | `255.248.0.0` | 8 in octet 2 | 524,286 |  |
| /14 | `255.252.0.0` | 4 in octet 2 | 262,142 |  |
| /15 | `255.254.0.0` | 2 in octet 2 | 131,070 |  |
| /16 | `255.255.0.0` | 1 in octet 2 | 65,534 |  |
| /17 | `255.255.128.0` | 128 in octet 3 | 32,766 |  |
| /18 | `255.255.192.0` | 64 in octet 3 | 16,382 |  |
| /19 | `255.255.224.0` | 32 in octet 3 | 8,190 |  |
| /20 | `255.255.240.0` | 16 in octet 3 | 4,094 |  |
| /21 | `255.255.248.0` | 8 in octet 3 | 2,046 |  |
| /22 | `255.255.252.0` | 4 in octet 3 | 1,022 |  |
| /23 | `255.255.254.0` | 2 in octet 3 | 510 |  |
| /24 | `255.255.255.0` | 1 in octet 3 | 254 | one "class C sized" LAN |
| /25 | `255.255.255.128` | 128 in octet 4 | 126 |  |
| /26 | `255.255.255.192` | 64 in octet 4 | 62 |  |
| /27 | `255.255.255.224` | 32 in octet 4 | 30 |  |
| /28 | `255.255.255.240` | 16 in octet 4 | 14 |  |
| /29 | `255.255.255.248` | 8 in octet 4 | 6 |  |
| /30 | `255.255.255.252` | 4 in octet 4 | 2 | classic point-to-point link |
| /31 | `255.255.255.254` | 2 in octet 4 | 2 | point-to-point links only (RFC 3021) |
| /32 | `255.255.255.255` | — | 1 | single host / loopback route |

## The one octet you need to know cold

| Bits borrowed in the octet | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|
| Mask value | 128 | 192 | 224 | 240 | 248 | 252 | 254 | 255 |
| Block size | 128 | 64 | 32 | 16 | 8 | 4 | 2 | 1 |

Powers of two: 2, 4, 8, 16, 32, 64, 128, 256, 512, 1,024, 2,048, 4,096, 8,192, 16,384, 32,768, 65,536.

## Hosts → smallest subnet

| Hosts needed | Prefix | Hosts needed | Prefix |
|---|---|---|---|
| up to 2 | /30 | up to 254 | /24 |
| up to 6 | /29 | up to 510 | /23 |
| up to 14 | /28 | up to 1,022 | /22 |
| up to 30 | /27 | up to 2,046 | /21 |
| up to 62 | /26 | up to 4,094 | /20 |
| up to 126 | /25 | up to 65,534 | /16 |

## Special IPv4 ranges

| Range | What it is |
|---|---|
| `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16` | Private (RFC 1918). Not routed on the internet, so they need NAT to reach it |
| `127.0.0.0/8` | Loopback |
| `169.254.0.0/16` | Link-local (APIPA). A client that shows this asked for DHCP and got no reply |
| `100.64.0.0/10` | Shared address space for carrier-grade NAT |
| `224.0.0.0/4` | Multicast (old "class D"). OSPF uses 224.0.0.5 and 224.0.0.6 |
| `0.0.0.0/0` | Default route: matches everything, with the shortest possible prefix |
| `255.255.255.255` | Limited broadcast. A DHCP Discover is sent here |

## Traps the exam likes

- **An address ending in .0 or .255 isn't automatically invalid.** In `10.20.0.0/22`, `10.20.1.0` and `10.20.1.255` are ordinary hosts. Only `10.20.0.0` and `10.20.3.255` are reserved.
- **A wrong mask on one host** can make it think a neighbour is local (or remote) when it isn't. Always compute the subnet from *both* ends.
- **Longest prefix beats administrative distance.** AD only decides between routes to the *same* prefix and length.
- **/31** has no network or broadcast address. Both addresses are usable, on point-to-point links only.
