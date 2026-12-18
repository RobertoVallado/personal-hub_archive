---
title: "1.5 Ethernet LAN switching"
description: The Ethernet frame, MAC addresses, how a switch learns, forwards, floods and ages entries, and how ARP connects IP to MAC.
---

# 1.5 Ethernet LAN switching

<div class="cp-meta"><span class="cp-tag cp-tag--v2">v2.0 · 2.4</span><span class="cp-tag">Part 1</span></div>

!!! tip "Watch first: Jeremy's IT Lab"
    - [Day 5: Ethernet LAN Switching (Part 1)](https://www.youtube.com/watch?v=u2n762WG0Vo)
    - [Day 6: Ethernet LAN Switching (Part 2)](https://www.youtube.com/watch?v=5q1pqdmdPjo) and the [Day 6 Lab: Analyzing Ethernet Switching](https://www.youtube.com/watch?v=Ig0dSaOQDI8)

v2.0 topic 2.4 asks you to interpret Layer 2 behaviour: MAC learning and aging, frame flooding and the MAC address table. This chapter covers the frame itself, what a switch does with it, and how ARP gets a host from "I know the IP" to "I know the MAC".

## The Ethernet frame

| Field | Size | Purpose |
|---|---|---|
| Preamble | 7 bytes | Alternating 1s and 0s, so the receiver can synchronise its clock |
| SFD | 1 byte | Start frame delimiter: "the frame starts after this byte" |
| Destination MAC | 6 bytes | Who the frame is for |
| Source MAC | 6 bytes | Who sent it |
| Type / Length | 2 bytes | What is inside: `0x0800` IPv4, `0x86DD` IPv6, `0x0806` ARP |
| Payload | 46–1500 bytes | The packet. Padded up to 46 bytes if shorter |
| FCS | 4 bytes | Frame check sequence: a CRC used to detect corruption |

Preamble and SFD are usually not counted as part of the frame, so a frame is **64 to 1518 bytes** (header 14 + payload 46–1500 + FCS 4). Anything shorter is a *runt* and anything longer a *giant*, as covered in chapter 1.2. A frame that fails its FCS check is dropped; Ethernet does not retransmit, so recovery is left to upper layers such as TCP.

The **destination** comes before the source so that a switch can start deciding where to send the frame as early as possible.

## MAC addresses

A MAC address is **48 bits** (6 bytes), written in hex as `0011.2233.4455` (Cisco), `00-11-22-33-44-55` (Windows) or `00:11:22:33:44:55` (Linux).

- The first 3 bytes are the **OUI** (organizationally unique identifier), assigned to the manufacturer. The last 3 bytes are assigned by the manufacturer.
- A *burned-in address* (BIA) is the one the hardware ships with. `show interfaces` shows both the current address and the BIA.

There are three kinds of destination:

| Type | Destination | Delivered to |
|---|---|---|
| Unicast | One device's MAC | That device |
| Broadcast | `ffff.ffff.ffff` | Every device in the VLAN (the *broadcast domain*) |
| Multicast | `0100.5e…` for IPv4, `3333…` for IPv6 | Devices that joined the group |

## What a switch does with a frame

A switch keeps a **MAC address table** (also called the CAM table) that maps MAC addresses to ports. For every frame, it does two things:

1. **Learn** from the *source*: it records the source MAC against the port the frame arrived on, or refreshes the existing entry.
2. **Forward** based on the *destination*:
    - **Known unicast**: forward out the one port in the table. If that is the port the frame came in on, the frame is dropped (*filtered*).
    - **Unknown unicast**: **flood** out every port in the VLAN except the one it came in on.
    - **Broadcast** (and multicast by default): flood the same way.

Dynamic entries **age out after 300 seconds** without traffic from that MAC. A host that moves to another port is relearned on the new port as soon as it sends a frame.

```text
SW1# show mac address-table
          Mac Address Table
-------------------------------------------
Vlan    Mac Address       Type        Ports
----    -----------       --------    -----
   1    0011.2233.4401    DYNAMIC     Gi0/1
   1    0011.2233.4402    DYNAMIC     Gi0/2
   1    00aa.bbcc.0010    DYNAMIC     Gi0/24
   1    00aa.bbcc.0011    DYNAMIC     Gi0/24
```

Several MACs on one port, like Gi0/24 here, usually means another switch or an AP is connected to that port. `clear mac address-table dynamic` empties the learned entries, and they come back as hosts send traffic.

## ARP: from IP address to MAC address

A host that wants to send a packet to an IP address in its own subnet needs that device's MAC to build the frame. **ARP** (Address Resolution Protocol) finds it:

```mermaid
sequenceDiagram
  participant A as PC-A 10.0.0.1<br/>MAC …0001
  participant SW as Switch
  participant B as PC-B 10.0.0.2<br/>MAC …0002
  A->>SW: ARP request, broadcast ffff.ffff.ffff<br/>"Who has 10.0.0.2? Tell 10.0.0.1"
  SW->>B: flooded to every port in the VLAN
  B->>SW: ARP reply, unicast to …0001<br/>"10.0.0.2 is at …0002"
  SW->>A: forwarded to the learned port
  Note over A: caches 10.0.0.2 → …0002
```

- The request is a **broadcast**. The reply is a **unicast**.
- Both sides cache the mapping in their **ARP table**: `arp -a` on Windows, `show arp` or `show ip arp` on IOS.
- For a destination in **another** subnet, the host ARPs for its **default gateway**, not the destination. The frame goes to the gateway's MAC while the packet keeps the real destination IP (chapter 1.3).

## Ping

`ping` sends ICMP **echo requests** and waits for **echo replies**. On IOS, the first ping to a new neighbour often shows `.!!!!`: the first request times out while ARP resolves the MAC, then the rest succeed. `!` is a reply, `.` a timeout and `U` "destination unreachable".

## Summary

| Topic | Remember |
|---|---|
| Frame size | 64–1518 bytes (not counting preamble and SFD) |
| Frame order | Preamble, SFD, **destination**, source, type, payload, FCS |
| MAC address | 48 bits; first 24 bits are the OUI |
| Learning | From the **source** MAC, against the ingress port |
| Unknown unicast or broadcast | Flooded out all ports in the VLAN except the ingress port |
| Aging | Dynamic entries removed after **300 s** of silence |
| ARP | Request broadcast, reply unicast; remote destinations → ARP for the gateway |
| `.!!!!` | First ping lost to ARP resolution; normal |

<div class="cp-quiz" data-quiz="1.5"></div>

<div class="cp-chapter-end" data-chapter="1.5"></div>
