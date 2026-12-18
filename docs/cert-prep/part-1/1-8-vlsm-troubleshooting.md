---
title: "1.8 VLSM and troubleshooting IPv4 addressing"
description: Allocating subnets of different sizes without overlap, and a checklist for finding the addressing mistake when a host can't communicate.
---

# 1.8 VLSM and troubleshooting IPv4 addressing

<div class="cp-meta"><span class="cp-tag cp-tag--v2">v2.0 · 1.3</span><span class="cp-tag">Part 1</span></div>

!!! tip "Watch first: Jeremy's IT Lab"
    - [Day 15: Subnetting (Part 3 - VLSM)](https://www.youtube.com/watch?v=z-JqCedc9EI) and the [Day 15 Lab: Subnetting (VLSM)](https://www.youtube.com/watch?v=Rn_E1Qv8--I)

v2.0 topic 1.3 says *troubleshoot* IPv4 addressing and subnetting. The skills are the same as chapter 1.7, used in two directions: designing an addressing plan that fits (VLSM), and looking at a broken host's settings to find what's wrong.

## VLSM: different sizes from one block

With fixed-length subnetting, every subnet has the same prefix. Real sites aren't like that: a user LAN needs 100 addresses, a printer VLAN 10, and a router link 2. **Variable-length subnet masking** cuts one block into subnets of different sizes.

The method:

1. List the requirements and sort them **largest first**.
2. For each, choose the smallest prefix that fits (chapter 1.7).
3. Allocate it at the **first free address** that is a multiple of its block size.
4. The next subnet starts right after the previous broadcast.

Allocating largest first guarantees each subnet starts on a valid boundary.

### Example

Block: `192.168.50.0/24`. Requirements: Sales 100 hosts, Engineering 50, Guests 20, Printers 10, and two router links.

| Subnet | Hosts needed | Prefix | Network | Range | Broadcast |
|---|---|---|---|---|---|
| Sales | 100 | /25 (126) | 192.168.50.0 | .1 – .126 | .127 |
| Engineering | 50 | /26 (62) | 192.168.50.128 | .129 – .190 | .191 |
| Guests | 20 | /27 (30) | 192.168.50.192 | .193 – .222 | .223 |
| Printers | 10 | /28 (14) | 192.168.50.224 | .225 – .238 | .239 |
| R1–R2 link | 2 | /30 (2) | 192.168.50.240 | .241 – .242 | .243 |
| R2–R3 link | 2 | /30 (2) | 192.168.50.244 | .245 – .246 | .247 |

Free for later: `192.168.50.248/29`. If you'd started with the router links at `.0`, Sales could no longer begin on a /25 boundary in the lower half.

### Spotting overlap

Two subnets overlap when one's range contains the other's network address. `10.1.0.0/22` (10.1.0.0 – 10.1.3.255) and `10.1.2.0/24` overlap; IOS refuses to configure overlapping subnets on two interfaces of the same router.

## Troubleshooting a host's addressing

When a host can't communicate, gather four things: **IP address, mask, default gateway, DNS server**.

| OS | Command |
|---|---|
| Windows | `ipconfig /all` |
| Linux | `ip addr`, `ip route` |
| macOS | `ifconfig`, `netstat -rn` |

Then check, in order:

1. **Is the address valid for the subnet?** It must not be the network or broadcast address. Work out the subnet from the address and mask.
2. **Does the mask match the rest of the subnet?** A wrong mask makes the host think some local hosts are remote or some remote hosts are local.
3. **Is the gateway in the same subnet as the host?** A host can't reach a gateway it believes is on another network.
4. **Is the gateway correct?** It must match the router interface or SVI address exactly.
5. **Is the address duplicated?** Windows reports a conflict; on IOS look for `%IP-4-DUPADDR` messages.
6. **Can it reach DNS?** `ping 8.8.8.8` works but `ping example.com` doesn't → DNS, not addressing.

### Example: a mask mistake

PC-A is `192.168.1.10/25`, gateway `192.168.1.1`. PC-B is `192.168.1.200/24`, gateway `192.168.1.1`. Both are on the same switch and VLAN, and the router interface is `192.168.1.1/24`.

- PC-B sees PC-A as local (both in 192.168.1.0/24) and ARPs for it directly. That works.
- PC-A sees PC-B (192.168.1.200) as **remote**, because its /25 runs from .0 to .127. It sends traffic for PC-B to the gateway.
- The router forwards it back onto the same segment. It works, but inefficiently and asymmetrically, and an ACL or firewall in the path can make it fail outright.

The fix: correct PC-A's mask to /24. Inconsistent masks are a favourite exam trap: one host's settings look fine in isolation, but don't match its neighbours.

### Example: gateway in another subnet

PC-C is `10.10.20.50/24` with gateway `10.10.2.1`. The host's subnet is 10.10.20.0/24, so the gateway is **not on its subnet**. Local traffic works and everything remote fails. Fix: set the gateway to the router's address in 10.10.20.0/24.

## Summary

| Topic | Remember |
|---|---|
| VLSM order | Largest subnet first, each on a multiple of its block size |
| Router links | /30 (or /31) |
| Overlap | One subnet's range contains another's network address |
| Host checklist | Valid address → consistent mask → gateway in the same subnet → correct gateway → no duplicate → DNS |
| Works locally, fails remotely | Gateway problem |
| Ping by IP works, by name fails | DNS problem |

<div class="cp-quiz" data-quiz="1.8"></div>

<div class="cp-chapter-end" data-chapter="1.8"></div>
