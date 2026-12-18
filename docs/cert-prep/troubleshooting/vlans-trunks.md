---
title: "Troubleshooting: VLANs and trunks"
description: A checklist for hosts that can't talk inside or across VLANs.
---

# Troubleshooting: VLANs and trunks

## Two hosts in the **same** VLAN can't talk

1. **Is each host port in the right VLAN?** `show vlan brief`, or `show interfaces fa0/x switchport` (look for *Access Mode VLAN*).
2. **Does the VLAN exist on every switch along the path?** A port assigned to a VLAN that doesn't exist is *inactive*. A transit switch without the VLAN drops its frames.
3. **Is the trunk actually trunking?** `show interfaces trunk`. If the port is missing from this output, it isn't a trunk.
    - DTP: `auto` + `auto` = access. `desirable` + `auto`/`desirable`/`trunk` = trunk. Best practice: `switchport mode trunk` on both ends, plus `switchport nonegotiate`.
    - One end trunk, the other a static access port: a mismatch, and traffic leaks or drops.
4. **Is the VLAN allowed, active, and forwarding on every trunk?** Read all four sections of `show interfaces trunk`. A VLAN that is allowed but missing from the last section is STP-blocked or pruned.
5. **Native VLAN match?** Both ends must agree. A mismatch keeps the trunk up but leaks untagged traffic between VLANs. CDP reports `NATIVE_VLAN_MISMATCH`.
6. **Port problems:** `show interfaces status` shows `err-disabled` (port security, BPDU guard), `notconnect`, or a speed/duplex issue.
7. **Host settings:** same subnet and mask on both hosts?

## Hosts in **different** VLANs can't talk

1. Everything above, for each VLAN involved.
2. **Gateway exists and is up:**
    - Router-on-a-stick: `show ip interface brief` lists each subinterface up/up, each with the right `encapsulation dot1q <vlan>` (`show vlans` on the router).
    - Layer 3 switch: `ip routing` is enabled, and the SVI (`interface vlan N`) is up/up. An SVI is down if the VLAN doesn't exist or no port in that VLAN is up and forwarding.
3. **Hosts use the right default gateway** (`ipconfig` / `ip route`).
4. **Routing table** has connected routes for both subnets (`show ip route connected`).
5. **ACLs** on the SVIs or subinterfaces (`show ip interface vlan N` → "Inbound/Outgoing access list").

## Quick reference

| Symptom | First suspect |
|---|---|
| Port listed under VLAN 1 | Missing `switchport access vlan` |
| Port missing from `show vlan brief` entirely | It's a trunk, or its VLAN was deleted (inactive) |
| Only one VLAN fails across a trunk | Allowed list (`allowed vlan` without `add` replaced it) or STP blocking |
| Everything fails across one link | Not trunking (DTP), or err-disabled |
| SVI down/down | VLAN not created, or no active ports in it |
| Router subinterface up/up but VLAN unreachable | Wrong dot1q tag |

Practice: [VLANs & trunks lab](../labs/vlans-trunks.md) · [show-output drills](../practice/show-output.md)
