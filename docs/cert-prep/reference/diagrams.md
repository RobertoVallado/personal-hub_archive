---
title: Diagrams
description: Step-by-step diagrams of the STP root bridge and port role election, the OSPF neighbour states and the DR/BDR election, plus the lab topologies.
---

# Diagrams

These diagrams show the decisions the protocols make, in the order they make them. Where it helps, a worked example follows that you can check against `show` output in the labs.

## STP root bridge and port roles

Every switch starts by claiming to be the root. Each BPDU it receives is compared with its own claim, and the better bridge ID wins. A bridge ID is the priority (default 32768 plus the VLAN number, the *extended system ID*) followed by the MAC address, and **lower is better**.

```mermaid
flowchart LR
  A([Switch boots]) --> B[Claims root:<br/>sends own BID]
  B --> C{Better root BID<br/>received?}
  C -- No --> G[[Root bridge:<br/>all ports designated]]
  C -- Yes --> E[Accepts that root,<br/>relays its BPDUs]
  E --> H[[Picks one<br/>root port]]
```

Once the root is known, every port gets a role, in this order:

```mermaid
flowchart LR
  A[[1 · Elect the<br/>root bridge]] --> B[[2 · Each non-root switch<br/>picks one ROOT port]]
  B --> C[[3 · Each segment picks<br/>one DESIGNATED port]]
  C --> D[[4 · Every other port<br/>is ALTERNATE: blocks]]
```

Steps 2 and 3 break ties the same way, stopping at the first row that separates the candidates:

| Tie-breaker | Root port (step 2) | Designated port (step 3) |
|---|---|---|
| 1st | Lowest total cost to the root | Lowest root cost advertised onto the segment |
| 2nd | Lowest bridge ID of the neighbour | Lowest bridge ID of the sender |
| 3rd | Lowest port ID of the neighbour (priority, then number) | Lowest port ID of the sender |

Every port on the root bridge is designated, because the root advertises cost 0 onto each of its segments.

**Default port costs** (short method): 10 Mbit/s = 100 · 100 Mbit/s = 19 · 1 Gbit/s = 4 · 10 Gbit/s = 2.

### Worked example

```mermaid
flowchart TB
  SW1["SW1 · 32769 · 0000.aaaa.0001<br/>ROOT"]
  SW2["SW2 · 32769 · 0000.aaaa.0002"]
  SW3["SW3 · 32769 · 0000.aaaa.0003"]
  SW1 -- "Gi0/1 DP — Gi0/1 RP<br/>cost 4" --- SW2
  SW1 -- "Gi0/2 DP — Gi0/1 RP<br/>cost 4" --- SW3
  SW2 -- "Gi0/2 DP — Gi0/2 ALT (blocking)<br/>cost 4" --- SW3
```

1. All priorities are 32769 (VLAN 1), so the lowest MAC wins: **SW1 is root**. Both its ports are designated.
2. SW2 and SW3 each reach the root directly at cost 4, so their Gi0/1 ports are **root ports**.
3. On the SW2–SW3 link both switches advertise root cost 4. The tie goes to the lower bridge ID, SW2, so **SW2 Gi0/2 is designated** and **SW3 Gi0/2 blocks**.

To move the root, lower a priority (`spanning-tree vlan 1 root primary`) rather than relying on MAC addresses. The oldest switch usually has the lowest MAC, which is rarely the one you want as root.

## OSPF neighbour states

```mermaid
stateDiagram-v2
  [*] --> Down
  Down --> Init: hello received
  Init --> TwoWay: own RID seen in<br/>neighbour's hello
  TwoWay --> ExStart: with DR/BDR,<br/>or point-to-point
  TwoWay --> TwoWay: DROTHER ↔ DROTHER<br/>stays here (normal)
  ExStart --> Exchange: master/slave agreed
  Exchange --> Loading: DBDs swapped
  Loading --> Full: missing LSAs received
  Full --> Down: dead timer expires
```

`2WAY/DROTHER` between two routers that are neither DR nor BDR is **healthy**. They only form full adjacencies with the DR and BDR. A neighbour stuck in `EXSTART` or `EXCHANGE` usually means an MTU mismatch; one that never leaves `INIT` usually means hellos only arrive in one direction.

## OSPF DR/BDR election

Elections happen only on broadcast and non-broadcast multi-access segments (Ethernet by default). A point-to-point link has no DR. Routers with priority 0 are never candidates.

```mermaid
flowchart TD
  A([Router joins the segment]) --> B[Waits 40 s: the wait timer]
  B --> C{DR and BDR<br/>already exist?}
  C -- Yes --> K[[Accepts them: no pre-emption]]
  C -- No --> E[BDR: highest priority,<br/>then highest router ID]
  E --> G{Is there a DR?}
  G -- No --> H[Promote BDR to DR,<br/>elect a new BDR the same way]
  G -- Yes --> I[[Done]]
  H --> I
```

What to remember:

- **Priority 0** means "never DR or BDR". Use it on routers that should stay DROTHER.
- **No pre-emption.** Changing a priority does nothing until the current DR fails or OSPF restarts on the segment (`clear ip ospf process`).
- **When the DR fails**, the BDR becomes DR and a new BDR is elected. The old DR coming back does not reclaim the role.
- Router ID order: `router-id` command → highest loopback IP → highest IP on an active interface.

```mermaid
sequenceDiagram
  participant R1 as R1 (pri 1, RID 1.1.1.1)
  participant R2 as R2 (pri 1, RID 2.2.2.2)
  participant R3 as R3 (pri 1, RID 3.3.3.3)
  participant R4 as R4 (pri 1, RID 4.4.4.4)
  Note over R1,R3: R1–R3 start together, R4 is still off
  R1->>R3: hellos (multicast 224.0.0.5)
  Note over R1,R3: wait timer expires · highest RID wins
  Note over R3: R3 becomes DR
  Note over R2: R2 becomes BDR
  R4->>R1: R4 boots with the highest RID
  Note over R4: sees an existing DR and BDR,<br/>becomes DROTHER anyway
  Note over R3: R3 fails
  Note over R2: BDR R2 is promoted to DR
  Note over R1,R4: new BDR election between R1 and R4<br/>R4 wins on router ID
```

Steps 1–3 of the [OSPF and DR/BDR lab](../labs/ospf-dr-bdr.md) reproduce the first half of this sequence; shutting down R3's Gi0/0 afterwards shows the second half.

## Lab topologies

Each lab page has its own topology diagram:

- [VLANs and trunks](../labs/vlans-trunks.md#topology)
- [Static and floating routes](../labs/static-floating.md#topology)
- [OSPF and DR/BDR](../labs/ospf-dr-bdr.md#topology)
- [Wireless](../labs/wireless.md#topology)
