---
title: "1.3 The layered models and encapsulation"
description: The OSI and TCP/IP models, what each layer does, and how data is wrapped and unwrapped on its way across a network.
---

# 1.3 The layered models and encapsulation

<div class="cp-meta"><span class="cp-tag cp-tag--v2">v2.0 · background for every domain</span><span class="cp-tag">Part 1</span></div>

!!! tip "Watch first: Jeremy's IT Lab"
    - [Day 3: How the TCP/IP Model Actually Works](https://www.youtube.com/watch?v=yM-XNq9ADlI)
    - [Day 3 Lab: OSI Model](https://www.youtube.com/watch?v=7nmYoL0t2tU)

The models are not an exam topic on their own, but the vocabulary is everywhere. "A Layer 2 problem", "a Layer 3 switch" and "the PDU at the transport layer" all assume you know the layers by number, name and job. This chapter gives you that, plus the one idea that makes troubleshooting systematic: **encapsulation**.

## Why layers

Networking is split into layers so that each one solves one problem and relies on the layer below without caring how it works. A web browser doesn't know whether the bits travel over Wi-Fi or fibre, and a switch doesn't know whether a frame carries a video call or an email. Each layer can change independently: Ethernet got 100 times faster without any change to TCP.

## The OSI model

The OSI reference model has seven layers. You need them in order, by number, with the job and an example of each.

| # | Layer | Job | Examples | PDU |
|---|---|---|---|---|
| 7 | Application | Interface between the network and the application | HTTP, DNS, SMTP, SSH | Data |
| 6 | Presentation | Data format, encryption, compression | Character encoding, TLS (loosely) | Data |
| 5 | Session | Opens, maintains and closes conversations | — | Data |
| 4 | Transport | End-to-end delivery between *applications*: ports, segmentation, reliability | TCP, UDP | **Segment** (TCP) / datagram (UDP) |
| 3 | Network | End-to-end delivery between *hosts* across networks: logical addressing and routing | IPv4, IPv6, ICMP | **Packet** |
| 2 | Data link | Delivery to the next device on the same link: physical addressing | Ethernet, 802.11 | **Frame** |
| 1 | Physical | Bits as signals: voltage, light, radio | Cables, connectors, RF | **Bits** |

A mnemonic from Layer 1 upwards: **P**lease **D**o **N**ot **T**hrow **S**ausage **P**izza **A**way.

Devices are often named after the highest layer they look at to forward traffic: a switch is a **Layer 2** device (MAC addresses), a router a **Layer 3** device (IP addresses), and a hub only repeats bits at **Layer 1**.

## The TCP/IP model

The OSI model is a teaching reference. The protocols actually in use belong to the **TCP/IP** suite, whose model has fewer layers:

| TCP/IP layer | OSI equivalent |
|---|---|
| Application | 7, 6, 5 |
| Transport | 4 |
| Internet | 3 |
| Link (network access) | 2, 1 |

Some books split the TCP/IP link layer into data link and physical, giving five layers. Either way, the exam vocabulary uses the **OSI numbers** ("Layer 3 switch", "Layer 2 loop").

## Encapsulation

When an application sends data, each layer adds its own **header** in front of what it received from above, and the data link layer also adds a **trailer**:

```mermaid
flowchart LR
  D[Data] -->|+ TCP header| S["Segment<br/>(L4 header + data)"]
  S -->|+ IP header| P["Packet<br/>(L3 + L4 + data)"]
  P -->|+ Ethernet header and FCS trailer| F["Frame<br/>(L2 + L3 + L4 + data + FCS)"]
  F -->|signal| B[Bits on the wire]
```

The receiver does the reverse, **de-encapsulation**: each layer reads and removes its own header and passes the rest up.

Two kinds of interaction are worth naming:

- **Same-layer interaction**: a layer on one host talks to the *same* layer on the other host. TCP on the client and TCP on the server exchange sequence numbers, and neither IP nor Ethernet reads them.
- **Adjacent-layer interaction**: a layer provides a service to the layer above it on the same host. IP delivers TCP's segment; TCP doesn't care how.

## Hop by hop vs end to end

As a packet crosses routers, the headers change at different rates:

| Header | Changes at each router? | Why |
|---|---|---|
| Layer 2 (Ethernet) | **Yes**, rebuilt every hop | Its MAC addresses identify the current link's sender and receiver only |
| Layer 3 (IP) | **No** for the addresses (TTL decrements) | Source and destination IP identify the two end hosts |
| Layer 4 (TCP/UDP) | **No** | Ports identify the applications at each end |

This is the most useful idea in the chapter. A router **strips** the incoming frame, looks at the IP destination, picks an exit, and **builds a new frame** for the next link. The exception is NAT, which deliberately rewrites addresses (Part 4).

## Using the layers to troubleshoot

Work through the layers in order, bottom-up or top-down, so that you don't skip a step:

| Layer | Question | Tool |
|---|---|---|
| 1 | Is there a link? | Interface status, LEDs, `show interfaces` counters (chapter 1.2) |
| 2 | Is the frame reaching the right port and VLAN? | `show mac address-table`, `show vlan brief` |
| 3 | Do the IP address, mask and gateway make sense? Is there a route? | `ipconfig`, `show ip route`, `ping` |
| 4 | Is the port open or filtered? | ACLs, firewall rules |
| 7 | Does the application work? Is DNS resolving? | Browser, `nslookup` |

## Summary

| Concept | Remember |
|---|---|
| OSI order (1→7) | Physical, Data link, Network, Transport, Session, Presentation, Application |
| PDUs | Bits → frame → packet → segment → data |
| TCP/IP model | Link, Internet, Transport, Application |
| Encapsulation | Headers added on the way down; a trailer (FCS) only at Layer 2 |
| Per hop | Layer 2 header is rebuilt; IP addresses and ports stay the same (except with NAT) |
| Same-layer interaction | Peers at the same layer on different hosts |
| Adjacent-layer interaction | Service from one layer to the one above on the same host |

<div class="cp-quiz" data-quiz="1.3"></div>

<div class="cp-chapter-end" data-chapter="1.3"></div>
