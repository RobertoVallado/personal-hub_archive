---
title: "Troubleshooting: OSPF adjacencies"
description: What stops two OSPF routers from becoming neighbours, in the order to check it.
---

# Troubleshooting: OSPF adjacencies

Work from the bottom up. Each step lists the command that proves or rules out the cause.

## 1. Is the link itself working?

| Check | Command | Healthy |
|---|---|---|
| Interface up/up | `show ip interface brief` | Both ends `up / up` |
| Same subnet and mask | `show ip interface gi0/0` | Both IPs in one subnet, identical mask |
| Basic reachability | `ping <neighbour IP>` | Replies |

If the neighbour isn't pingable on the shared link, OSPF isn't your problem yet.

## 2. Is OSPF running on the interface?

- `show ip ospf interface brief`: the interface must be listed. If not, the `network` statement or wildcard doesn't match the interface IP, or `ip ospf <pid> area <a>` is missing.
- `show ip protocols`: look for **Passive Interface(s)**. A passive interface sends no hellos, so it never gets a neighbour.

## 3. Do the hello parameters match?

`show ip ospf interface gi0/0` on **both** routers and compare:

| Must match | Must be different | Doesn't matter |
|---|---|---|
| Area ID | Router ID | Process ID |
| Hello and dead intervals | Interface IPs | Interface cost |
| Subnet and mask (broadcast / non-p2p links) | | Priority (affects DR election only) |
| Authentication (type and key) | | |
| Stub-area flags | | |
| Network type compatibility (see below) | | |

## 4. Where does the adjacency stop?

`show ip ospf neighbor` and read **State**:

| State seen | Meaning | Likely cause |
|---|---|---|
| (neighbour missing) | No valid hellos are being received from it | Steps 1–3: passive interface, area, timers, subnet, ACL blocking 224.0.0.5 |
| `INIT` | I hear them, they don't list me in their hellos | One-way problem: ACL or filtering in one direction |
| `2WAY/DROTHER` | Normal between two DROTHERs on a broadcast segment | Nothing, unless one of them *should* be DR/BDR |
| `EXSTART` / `EXCHANGE` (stuck) | Database description exchange failing | **MTU mismatch** (`show interfaces` → MTU, or `ip mtu`) |
| `LOADING` (stuck) | LSA requests failing | Corrupt or mismatched LSAs (rare at this level) |
| `FULL` | Adjacent | Healthy. If routes are still missing, look at what is *advertised* |

## 5. Adjacent, but routes are missing?

- The prefix isn't advertised: the `network` statement doesn't cover it, or the interface isn't in OSPF.
- A better route exists from another source: check the AD with `show ip route <prefix>`.
- **Duplicate router IDs** cause flapping and missing routes (`%OSPF-4-DUP_RTRID_NBR`).
- Network type mismatch: one side `point-to-point`, the other `broadcast`. They may reach FULL, but routes don't install correctly. Make them match.
- Default route missing on other routers: `default-information originate` is missing, or the originating router has no default route of its own.

## DR/BDR reminders

- Election: highest **priority**, then highest **router ID**. Priority 0 = never DR/BDR.
- **Not pre-emptive**: a new better router doesn't take over. Use `clear ip ospf process` to force a new election.
- DROTHERs go FULL with the DR and BDR only. Other DROTHERs stay at 2WAY.
- Point-to-point network type: no election at all, shown as `FULL/ -`.

Practice: [OSPF lab](../labs/ospf-dr-bdr.md) · [show-output drills](../practice/show-output.md)
