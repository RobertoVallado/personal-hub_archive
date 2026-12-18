---
title: "1.2 Cables, interfaces and physical-layer problems"
description: Copper and fibre Ethernet, speed and duplex, and how to read interface counters to find a physical-layer fault.
---

# 1.2 Cables, interfaces and physical-layer problems

<div class="cp-meta"><span class="cp-tag cp-tag--v2">v2.0 · 1.1</span><span class="cp-tag">Part 1</span></div>

!!! tip "Watch first: Jeremy's IT Lab"
    - [Day 2: Interfaces and Cables](https://www.youtube.com/watch?v=ieTH5lVhNaY) and the [Day 2 Lab: Connecting Devices](https://www.youtube.com/watch?v=K6Qt23sY68Y)
    - [Day 9: Switch Interfaces](https://www.youtube.com/watch?v=cCqluocfQe0) and the [Day 9 Lab: Configuring Interfaces](https://www.youtube.com/watch?v=rzDb5DoBKRk)

Exam topic 1.1 asks you to **diagnose interface and cable issues**: collisions, errors, duplex and speed mismatches. You'll get a `show interfaces` output and have to say what is wrong. This chapter covers what the cables are, how the two ends agree on speed and duplex, and what each error counter means.

## Ethernet over copper

Most LAN links are **UTP** (unshielded twisted pair) copper with RJ45 connectors. The standards you need to recognise are named *speed* + *BASE* (baseband) + *medium*:

| Standard | Common name | Speed | Pairs used | Max length |
|---|---|---|---|---|
| 10BASE-T | Ethernet | 10 Mbit/s | 2 | 100 m |
| 100BASE-TX | Fast Ethernet | 100 Mbit/s | 2 | 100 m |
| 1000BASE-T | Gigabit Ethernet | 1 Gbit/s | 4 | 100 m |
| 10GBASE-T | 10 Gigabit Ethernet | 10 Gbit/s | 4 | 100 m (Cat 6a) |

The 100 m limit is the number to remember for any twisted-pair Ethernet. Beyond it, the signal degrades and errors climb.

10BASE-T and 100BASE-TX send on one pair and receive on another. That raises a question: which pair does each end transmit on?

- **PCs, routers, firewalls and servers** transmit on pins 1–2 and receive on 3–6.
- **Switches and hubs** do the opposite: they transmit on 3–6 and receive on 1–2.

So a PC-to-switch link uses a **straight-through** cable, while two devices of the same kind (switch–switch, router–router, PC–PC, or PC–router) traditionally need a **crossover** cable that swaps the pairs. Modern interfaces support **Auto-MDIX**: they detect the cable type and swap pairs internally, so either cable works. The exam may still ask which cable a diagram "requires", and the answer follows the rule above. Gigabit and faster use all four pairs in both directions at once.

## Ethernet over fibre

Fibre carries light instead of electricity. It is immune to electromagnetic interference and reaches much further, which is why it is used between buildings and on uplinks. Switches usually take fibre through a pluggable **SFP** or **SFP+** transceiver, so one port can accept different optics.

| | Multimode fibre (MMF) | Single-mode fibre (SMF) |
|---|---|---|
| Core | Wider (50 or 62.5 µm) | Narrow (about 9 µm) |
| Light source | Cheaper LED/VCSEL | Laser |
| Distance | Hundreds of metres | Kilometres |
| Cost | Lower | Higher (the optics, not the cable) |

Fibre uses one strand to transmit and one to receive, so a link has two strands, or a single strand with two wavelengths (BiDi optics). Examples: 1000BASE-SX (multimode, short) and 1000BASE-LX (single-mode capable, long).

## Speed and duplex

**Duplex** is whether a device can send and receive at the same time.

- **Full duplex**: both at once. This is how every switched link should run, and collisions cannot happen.
- **Half duplex**: one direction at a time. This is a leftover from hubs, where all devices shared one *collision domain* and used **CSMA/CD**: listen, send, detect a collision, back off and retry.

By default, both ends **autonegotiate**: they advertise their capabilities and pick the best common speed and duplex. If you hard-code one end and leave the other on auto, the auto side can still *sense* the speed from the signal, but it cannot learn the duplex. A Cisco device then falls back to **half duplex at 10 or 100 Mbit/s** and **full duplex at 1 Gbit/s and above**.

That is how a **duplex mismatch** happens: one side runs full and the other half. The link comes up and pings work, but it is slow under load, and the two sides show different symptoms:

| Side | What it sees | Why |
|---|---|---|
| Half-duplex side | **Late collisions** and collisions | It sees the other side transmitting while it is still sending, past the point where a collision should be possible |
| Full-duplex side | **CRC errors** and **runts** | The half-duplex side aborts frames when it thinks there was a collision, so truncated, corrupted frames arrive |

!!! tip "Rule of thumb"
    Late collisions on a modern switched network almost always mean a duplex mismatch. Fix it by setting both ends the same way, ideally both on auto.

A **speed mismatch** is different: if the two ends are hard-coded to different speeds, the link simply stays **down/down**.

## Configuring interfaces

```text
SW1(config)# interface range fastethernet0/1 - 12
SW1(config-if-range)# description End-user ports
SW1(config-if-range)# speed 100
SW1(config-if-range)# duplex full
SW1(config-if-range)# exit
SW1(config)# interface fastethernet0/24
SW1(config-if)# shutdown
```

- `interface range` configures many ports at once. Ranges can be lists: `int range f0/1 - 4 , f0/10`.
- `description` costs nothing and saves time later. It appears in `show interfaces description` and `show interfaces status`.
- Switch ports are **enabled by default**. Router interfaces are **shut down by default** and need `no shutdown`. Shutting down unused switch ports is good security practice.

## Reading interface status

`show ip interface brief` gives two status columns. Read them as a pair:

| Status / Protocol | Meaning | Look at |
|---|---|---|
| up / up | Working at Layers 1 and 2 | — |
| administratively down / down | Someone typed `shutdown` | `no shutdown` |
| down / down | No signal | Cable, the other end, speed mismatch |
| up / down | Signal but Layer 2 fails | Encapsulation or keepalive mismatch (serial links) |
| down / down (err-disabled) | Disabled by a protection feature | `show interfaces status err-disabled` (Part 2) |

On a switch, `show interfaces status` adds the VLAN, duplex and speed. An `a-` prefix, as in `a-full` and `a-100`, means the value was autonegotiated.

## Reading the error counters

`show interfaces` prints a block like this for each interface. The bottom section is where physical faults appear:

```text
FastEthernet0/1 is up, line protocol is up (connected)
  Hardware is Fast Ethernet, address is 0011.2233.4401 (bia 0011.2233.4401)
  Description: To SW2
  MTU 1500 bytes, BW 100000 Kbit/sec, DLY 100 usec,
  Full-duplex, 100Mb/s, media type is 10/100BaseTX
  ...
     84211 packets input, 9310254 bytes, 0 no buffer
     Received 1200 broadcasts (0 multicasts)
     37 runts, 0 giants, 0 throttles
     412 input errors, 375 CRC, 0 frame, 0 overrun, 0 ignored
     ...
     70122 packets output, 7712004 bytes, 0 underruns
     0 output errors, 0 collisions, 1 interface resets
     0 late collision, 0 deferred
```

| Counter | Meaning | Typical cause |
|---|---|---|
| **Runts** | Frames shorter than 64 bytes | Collisions or a duplex mismatch |
| **Giants** | Frames longer than 1518 bytes (the maximum standard frame) | MTU mismatch, or jumbo frames sent to a port not configured for them |
| **CRC** | Frames whose FCS check failed | Bad cable, interference, duplex mismatch |
| **Frame** | Frames with a non-whole number of bytes | Usually the same causes as CRC |
| **Input errors** | Total of runts, giants, CRC, frame and others | — |
| **Output errors** | Frames that failed to send | Often a symptom of collisions |
| **Collisions** | Retransmissions caused by collisions | Normal only on half duplex |
| **Late collisions** | Collisions after the first 64 bytes | **Duplex mismatch**, or cables longer than 100 m |

The sample above is the full-duplex end of a duplex mismatch: runts and CRC errors, but no collisions. The other end would show late collisions.

Counters accumulate from boot or the last `clear counters`. To find out whether a problem is happening *now*, clear the counters, wait, and look again.

## Summary

| Topic | Remember |
|---|---|
| Copper length | 100 m for every twisted-pair standard |
| Straight vs crossover | Different device groups → straight; same group → crossover (Auto-MDIX makes either work) |
| MMF vs SMF | Multimode: short, cheaper optics. Single-mode: long, laser |
| Autonegotiation fallback | Half duplex at 10/100, full at 1000+, when the other end is hard-coded |
| Duplex mismatch | Half side: late collisions. Full side: CRC errors and runts |
| Speed mismatch | Link stays down/down |
| Runt / giant | Below 64 bytes / above 1518 bytes |
| Router vs switch ports | Router interfaces start shut down; switch ports start enabled |

<div class="cp-quiz" data-quiz="1.2"></div>

<div class="cp-chapter-end" data-chapter="1.2"></div>
