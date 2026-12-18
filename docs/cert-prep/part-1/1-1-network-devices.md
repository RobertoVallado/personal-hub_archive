---
title: "1.1 Network devices"
description: What each box on a network diagram does, and why it is there.
---

# 1.1 Network devices

<div class="cp-meta"><span class="cp-tag cp-tag--v2">v2.0 · background for 1.x and 2.x</span><span class="cp-tag">Part 1</span></div>

!!! tip "Watch first: Jeremy's IT Lab"
    - [Day 1: Network Devices](https://www.youtube.com/watch?v=H8W9oMNSuwo)
    - [Day 1 Lab: Packet Tracer Introduction](https://www.youtube.com/watch?v=a1Im6GYaSno)
    - [Day 1 Extra: Anki Flashcards](https://www.youtube.com/watch?v=6Atw8oMtVTA). Jeremy explains how to use his own flashcard deck. Cert Prep's flashcards are separate and written from scratch.

The v2.0 outline no longer has a "name the device" topic. Every later topic still assumes you know instantly what each box on a diagram does: diagnosing a cable fault, building a trunk, or deciding which device drops a packet. This chapter is that vocabulary.

## What a network is for

A network lets **endpoints** exchange data. Endpoints, also called *hosts*, are the things people and applications actually use: laptops, phones, servers, printers, IP cameras, VoIP phones and IoT sensors. Everything else on the diagram exists to move their traffic, protect it or manage it.

Hosts take two roles, and the same machine can play both:

- A **client** asks for something, such as a web page, a file or an IP address.
- A **server** provides it.

"Server" describes a *role*, not a type of hardware. A laptop running a file share is a server for that service.

## Switches: forwarding inside a LAN

A **switch** connects devices that belong to the same local network (LAN). It has many Ethernet ports, often 24 or 48, and forwards each **frame** based on the destination **MAC address**. It learns which MAC lives on which port by looking at the *source* address of the frames that arrive. Chapter 1.5 covers this in detail.

Three things to remember:

- A switch does **not** move traffic *between* networks. Two PCs in different subnets need a router (or a Layer 3 switch), even if both are plugged into the same switch.
- Switches are the most common device in a campus network. **Access-layer switches** connect end users, and **distribution and core switches** aggregate them.
- A frame for an unknown destination is **flooded** out every other port in the same VLAN. That is normal behaviour, not a fault.

## Routers: forwarding between networks

A **router** connects *different* networks: your LAN to the internet, one branch to another, or one subnet to another. It forwards **packets** based on the destination **IP address**, using its **routing table**. Reading that table, covered in Part 3, is one of the most heavily tested skills on the exam.

Routers usually have few ports compared with switches, but each one sits in a different network. In a small office, the "router" from the ISP often combines a router, a small switch, a wireless access point and a basic firewall in one box.

## Layer 3 switches: both jobs

A **Layer 3 (multilayer) switch** forwards frames like a switch *and* routes packets between VLANs like a router, in hardware and at full speed. In enterprise campuses they commonly route between the VLANs at the distribution layer. Part 2 shows how they do it with SVIs (switch virtual interfaces).

!!! example "Two plausible answers"
    *"Hosts in VLAN 10 and VLAN 20 must communicate. Which device is required?"* Both "a router" and "a Layer 3 switch" are correct ways to route between VLANs. Read the scenario. If it says the solution must use the existing distribution switches, the answer is the Layer 3 switch.

## Firewalls and IPS: deciding what is allowed

A **firewall** sits at a trust boundary, typically between the inside network and the internet, and permits or denies traffic according to rules.

- A **stateful** firewall remembers outgoing connections, so replies to traffic you started are allowed back in automatically while unsolicited inbound traffic is blocked.
- A **next-generation firewall (NGFW)** adds deeper inspection on top: it identifies applications regardless of port, filters URLs, and usually includes an **IPS**.
- An **IPS (intrusion prevention system)** inspects traffic for known attack patterns and drops matches inline. An *IDS* only alerts.

A firewall can be a dedicated appliance, or the same function can run as a VM or in the cloud.

## Wireless: access points and controllers

An **access point (AP)** bridges wireless clients onto the wired network. To the switch it plugs into, the AP is just another Ethernet device, usually powered over that same cable (see PoE below).

In larger deployments, dozens or hundreds of APs are managed centrally by a **wireless LAN controller (WLC)**. The WLC pushes configuration, coordinates channels and power, and handles client roaming. Lightweight APs depend on the WLC. Autonomous APs are configured one by one. Chapter 1.11 covers the radio side and Part 2 covers the switch port an AP plugs into.

## Power over Ethernet

**PoE** delivers electrical power over the same twisted-pair cable that carries data. The switch is the **PSE** (power sourcing equipment) and the AP, phone or camera is the **PD** (powered device). The switch negotiates how much power each device needs and has a total **power budget** shared across all ports. If a new AP won't come up while the old ones work, a budget that has run out is a classic answer.

## Reading a diagram

Exam diagrams use standard icons:

| Icon looks like | Device | Forwards based on |
|---|---|---|
| Box with arrows pointing in opposite directions | Switch | MAC address (frames) |
| Round puck with crossing arrows | Router | IP address (packets) |
| Switch icon with a router-style arrow | Layer 3 switch | Both |
| Brick wall | Firewall | Rules and connection state |
| Small dome or antenna | Access point | Bridges Wi-Fi to Ethernet |
| Cloud | A network you don't control (internet, WAN) | — |

## Summary

| Device | Main job | Key fact for the exam |
|---|---|---|
| Endpoint / host | Sends and receives data | Client and server are roles, not hardware |
| Switch | Forwards frames within a LAN | Learns MACs from **source** addresses; floods unknown destinations |
| Router | Forwards packets between networks | Uses the routing table; each interface is a different network |
| Layer 3 switch | Switches *and* routes between VLANs | Uses SVIs; common at the distribution layer |
| Firewall / NGFW | Filters traffic between zones | Stateful: replies to inside-initiated traffic are allowed back |
| IPS | Blocks attack patterns inline | IDS alerts only; IPS drops |
| AP / WLC | Wireless access / central wireless control | Lightweight APs rely on a WLC |
| PoE switch | Powers devices over Ethernet | Power budget is shared; PSE powers PD |

<div class="cp-quiz" data-quiz="1.1"></div>

<div class="cp-chapter-end" data-chapter="1.1"></div>
