---
title: "Lab: Static, host and floating routes"
description: Network, host and floating static routes between two routers with a primary and a backup link.
---

# Lab: Static, host and floating routes

<div class="cp-meta"><span class="cp-tag cp-tag--v2">v2.0 · 3.1, 3.2</span><span class="cp-tag">~40 min</span></div>

**Watch first:** Jeremy's [Day 11 Lab 1](https://www.youtube.com/watch?v=XHxOtIav2k8), [Day 11 Lab 2 (troubleshooting)](https://www.youtube.com/watch?v=3z8YGEVFTiA) and [Day 24 Lab (floating static routes)](https://www.youtube.com/watch?v=KuKC0G3LZc8).

<div class="cp-lab" data-lab="static-floating"></div>

## Topology

```mermaid
flowchart LR
  PC1["PC1<br/>192.168.1.10"] --- R1
  R1["R1"] ---|"Gi0/0 · PRIMARY · 10.0.12.0/30"| R2["R2<br/>Lo0 2.2.2.2/32"]
  R1 ---|"Gi0/1 · BACKUP · 10.0.21.0/30"| R2
  R2 --- PC2["PC2<br/>192.168.2.10"]
```

| Device | Interface | Address |
|---|---|---|
| R1 | Gi0/0 / Gi0/1 / Gi0/2 | 10.0.12.1/30 · 10.0.21.1/30 · 192.168.1.1/24 |
| R2 | Gi0/0 / Gi0/1 / Gi0/2 / Lo0 | 10.0.12.2/30 · 10.0.21.2/30 · 192.168.2.1/24 · 2.2.2.2/32 |

Starting configs with all interface addressing: [static-floating-start.txt](files/static-floating-start.txt).

## Steps

1. **Check what each router knows before adding anything.** `show ip route` on R1 should have only connected (C) and local (L) routes.

    *Why:* a router only knows its directly connected networks. Everything else must be configured or learned. PC1 → PC2 fails right now.

2. **Primary routes**, one per direction:
    ```text
    R1(config)# ip route 192.168.2.0 255.255.255.0 10.0.12.2
    R2(config)# ip route 192.168.1.0 255.255.255.0 10.0.12.1
    ```

    *Why:* routing is per direction. R1 knowing the way to LAN2 doesn't help replies from PC2 if R2 has no route back to LAN1. One-way static routes are the most common static-routing fault.

3. **Floating static backups** over the second link, with AD 5:
    ```text
    R1(config)# ip route 192.168.2.0 255.255.255.0 10.0.21.2 5
    R2(config)# ip route 192.168.1.0 255.255.255.0 10.0.21.1 5
    ```

    *Why:* both routes point to the same prefix, so the lower AD (1) wins and the AD-5 route stays out of the routing table, floating, until the primary is withdrawn.

4. **Host route** to R2's "server" address, forced over the backup link:
    ```text
    R1(config)# ip route 2.2.2.2 255.255.255.255 10.0.21.2
    ```

    *Why:* a /32 is the longest possible match, so it overrides any shorter route that also covers 2.2.2.2. R2 already has connected routes back toward R1 for replies.

5. **Default route instead of specifics (optional)**: on R1, replace the step-2 route with `ip route 0.0.0.0 0.0.0.0 10.0.12.2`.

    *Why:* a stub router with one exit doesn't need to know every remote prefix. Look for "Gateway of last resort" in the routing table.

## Verify

- [ ] `show ip route static` on R1 lists `S 192.168.2.0/24 [1/0] via 10.0.12.2`, and **not** the AD-5 route.
- [ ] `show running-config | include ip route` shows *both* routes to 192.168.2.0/24. The running config holds routes the table doesn't use.
- [ ] PC1 pings PC2, and `tracert 192.168.2.10` from PC1 goes through 10.0.12.2.
- [ ] `show ip route 2.2.2.2` on R1 shows the /32 via 10.0.21.2.
- [ ] Shut R1 Gi0/0. The AD-5 route appears as `S 192.168.2.0/24 [5/0] via 10.0.21.2` and pings still work.
- [ ] `no shutdown` Gi0/0 again, and the primary route returns.
- [ ] You can explain why shutting R1's Gi0/0 triggers the failover, but a failure *beyond* a switch between R1 and R2 would not. See fault 3.

## Break it, fix it

1. Remove R2's route back to 192.168.1.0/24 (both the primary and the floating one).

    ??? success "What you should see, and the fix"
        PC1's pings to PC2 time out, yet R1's routing table looks perfect. The echo request arrives, but R2 has no route for the reply. `debug ip icmp` on R2, or a ping *from R2* to 192.168.1.10, proves it. Fix: add the return route. **Always check both directions.**

2. On R1, change the floating route's AD to 1, so both routes have AD 1.

    ??? success "What you should see, and the fix"
        Both routes are installed and R1 **load-shares** across the two links (`show ip route` lists two "via" lines under one prefix). That isn't a backup design. Fix: set the AD back to a higher value.

3. Put a switch between R1 Gi0/0 and R2 Gi0/0, then unplug the R2 side.

    ??? success "What you should see, and the fix"
        R1 Gi0/0 stays **up/up** because it still sees the switch. The connected route stays, the next hop 10.0.12.2 still looks valid, and the primary static stays in the table, so traffic black-holes. Static routes don't detect a far-end failure. Real networks solve this with a dynamic routing protocol, or with IP SLA tracking (beyond the exam).

4. Configure the primary route with the wrong next hop: `ip route 192.168.2.0 255.255.255.0 10.0.12.3`.

    ??? success "What you should see, and the fix"
        The route still installs, because 10.0.12.3 sits in a connected subnet, so the router treats it as resolvable. Pings fail with ARP for 10.0.12.3 never completing (check `show ip arp`). Fix the next hop. *Two plausible answers trap:* a wrong next hop doesn't stop the route from installing. An *unresolvable* one (not in any connected or routed network) does.
