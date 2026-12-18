---
title: "Lab: VLANs, trunks and router-on-a-stick"
description: Two access switches, an 802.1Q trunk, a safe native VLAN and inter-VLAN routing on a router.
---

# Lab: VLANs, trunks and router-on-a-stick

<div class="cp-meta"><span class="cp-tag cp-tag--v2">v2.0 · 2.1, 2.2, 2.4</span><span class="cp-tag">~45 min</span></div>

**Watch first:** Jeremy's [Day 16 Lab](https://www.youtube.com/watch?v=-tq7f3xtyLQ), [Day 17 Lab](https://www.youtube.com/watch?v=iRkFE_lpYgc) and [Day 18 Lab](https://www.youtube.com/watch?v=MQcCr3QW1vE) cover the same skills on his own topology.

<div class="cp-lab" data-lab="vlans-trunks"></div>

## Topology

```mermaid
flowchart LR
  R1["R1 (2911)<br/>Gi0/0 subinterfaces .10 .20"]
  SW1["SW1 (2960)"]
  SW2["SW2 (2960)"]
  PC1["PC1 · VLAN 10"]
  PC2["PC2 · VLAN 20"]
  PC3["PC3 · VLAN 10"]
  PC4["PC4 · VLAN 20"]
  R1 ---|"Gi0/0 ↔ Gi0/2 · trunk"| SW1
  SW1 ---|"Gi0/1 ↔ Gi0/1 · trunk, native 99"| SW2
  SW1 ---|Fa0/1| PC1
  SW1 ---|Fa0/2| PC2
  SW2 ---|Fa0/1| PC3
  SW2 ---|Fa0/2| PC4
```

| VLAN | Name | Subnet | Gateway (R1) | Hosts |
|---|---|---|---|---|
| 10 | SALES | 192.168.10.0/24 | 192.168.10.1 (Gi0/0.10) | PC1 .11, PC3 .13 |
| 20 | ENG | 192.168.20.0/24 | 192.168.20.1 (Gi0/0.20) | PC2 .12, PC4 .14 |
| 99 | NATIVE | — (no hosts) | — | — |

## Starting configs

Paste these first. They only set hostnames and quiet the console. Download: [vlans-trunks-start.txt](files/vlans-trunks-start.txt).

```text
! SW1 and SW2 (change the hostname)
hostname SW1
no ip domain-lookup
line con 0
 logging synchronous
```

Give each PC its IP, mask and gateway from the table on its *Desktop → IP Configuration* tab.

## Steps

1. **Create the VLANs on both switches.**
    ```text
    vlan 10
     name SALES
    vlan 20
     name ENG
    vlan 99
     name NATIVE
    ```

    *Why:* a switch only forwards frames for VLANs that exist in its own VLAN database. If VLAN 20 exists on SW1 but not SW2, SW2 drops VLAN 20 frames arriving on the trunk.

2. **Make the PC ports static access ports.**
    ```text
    interface fa0/1
     switchport mode access
     switchport access vlan 10
    interface fa0/2
     switchport mode access
     switchport access vlan 20
    ```

    *Why:* `switchport mode access` stops DTP from ever turning a user port into a trunk, a classic attack path. Unused ports should be shut down and moved to an unused VLAN for the same reason.

3. **Build the SW1–SW2 trunk** (on both switches, Gi0/1):
    ```text
    interface gi0/1
     switchport mode trunk
     switchport trunk native vlan 99
     switchport trunk allowed vlan 10,20,99
     switchport nonegotiate
    ```

    *Why:* the native VLAN is the one VLAN sent **untagged**. Moving it to an unused VLAN, and matching it on both ends, avoids VLAN-hopping tricks and native-mismatch leaks. The allowed list keeps VLANs off links that don't need them. `nonegotiate` turns off DTP once the trunk is static.

4. **Trunk SW1 to the router** (SW1 Gi0/2) with the same three lines, but allow `10,20` and keep the native VLAN at 99.

5. **Router-on-a-stick on R1:**
    ```text
    interface gi0/0
     no shutdown
    interface gi0/0.10
     encapsulation dot1q 10
     ip address 192.168.10.1 255.255.255.0
    interface gi0/0.20
     encapsulation dot1q 20
     ip address 192.168.20.1 255.255.255.0
    ```

    *Why:* each subinterface is the default gateway for one VLAN. `encapsulation dot1q N` tells the router which 802.1Q tag belongs to which subinterface. The physical interface just has to be up.

## Verify

- [ ] `show vlan brief` on both switches: VLANs 10, 20, 99 exist, Fa0/1 is in VLAN 10, Fa0/2 is in VLAN 20, and the trunk ports are *not* listed.
- [ ] `show interfaces trunk` on SW1: Gi0/1 and Gi0/2 show mode `on`, status `trunking`, native VLAN `99`.
- [ ] In the same output, the last block ("forwarding state and not pruned") lists 10 and 20 on both trunks.
- [ ] `show ip interface brief` on R1: Gi0/0, Gi0/0.10 and Gi0/0.20 are all up/up.
- [ ] `show ip route` on R1 has **C** routes for 192.168.10.0/24 and 192.168.20.0/24.
- [ ] PC1 pings PC3 (same VLAN, across the trunk, no router involved).
- [ ] PC1 pings PC2 (different VLAN, through R1). The first ping may time out while ARP resolves.
- [ ] `show mac address-table` on SW1: PC3's MAC is learned on Gi0/1, and R1's MAC on Gi0/2 in **both** VLAN 10 and 20.
- [ ] You can explain why R1's MAC appears in two VLANs on the same port.

## Break it, fix it

Do one fault at a time. Restore the working config before the next.

1. **On SW2 only**, set `switchport trunk native vlan 1` on Gi0/1.

    ??? success "What you should see, and the fix"
        The trunk stays up and tagged VLANs 10/20 still work. CDP logs `%CDP-4-NATIVE_VLAN_MISMATCH`. Untagged traffic would leak between VLAN 99 and VLAN 1. Fix: make the native VLAN match on both ends.

2. On SW1 Gi0/1, change the allowed list to `switchport trunk allowed vlan 10,99`.

    ??? success "What you should see, and the fix"
        PC2 ↔ PC4 fails, while PC1 ↔ PC3 works. `show interfaces trunk` shows 20 missing from "allowed". Fix: `switchport trunk allowed vlan add 20`. On the real exam, watch for `allowed vlan 20` *without* `add`, which **replaces** the list.

3. On SW2, `no vlan 20`.

    ??? success "What you should see, and the fix"
        PC4 loses connectivity. Its port is still configured for VLAN 20 but becomes **inactive**, and it disappears from `show vlan brief`. Fix: recreate VLAN 20. The port rejoins automatically.

4. On R1, change Gi0/0.20 to `encapsulation dot1q 30`.

    ??? success "What you should see, and the fix"
        PC2 and PC4 can't reach their gateway, and inter-VLAN routing for VLAN 20 fails. The subinterface is up/up, so `show ip int brief` looks fine. `show vlans` on the router (or `show run`) reveals the wrong tag. Fix the tag.

5. On SW1 Gi0/1, set `switchport mode dynamic auto`. Do the same on SW2.

    ??? success "What you should see, and the fix"
        `show interfaces trunk` is empty on that link, and the ports operate as access ports in VLAN 1. **auto + auto never forms a trunk.** Fix: set `switchport mode trunk` on both ends.
