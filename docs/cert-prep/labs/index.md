---
title: Labs
description: Hands-on Packet Tracer labs with verification checklists and break-it/fix-it variants.
---

# Labs

Do every lab, and for each step be able to say **why** it works, not just what to type. Each lab has:

- a **topology** and addressing plan,
- **starting configs** to paste in (hostnames and interface addresses, so you spend your time on the topic),
- **steps** with the reason behind each one,
- a **verify** checklist of `show` commands and what you should see. Ticks are saved in this browser,
- a **break it, fix it** section: faults to inject, the symptoms to look for, and a collapsed answer.

| Lab | Topics | Exam (v2.0) | Jeremy's IT Lab |
|---|---|---|---|
| [VLANs, trunks and router-on-a-stick](vlans-trunks.md) | Access ports, 802.1Q trunks, native VLAN, allowed list, ROAS | 2.1, 2.2, 2.4 | Day 16–18 labs |
| [Static, host and floating routes](static-floating.md) | Network, host, default and floating static routes, failover | 3.1, 3.2 | Day 11 labs, Day 24 lab |
| [OSPF and the DR/BDR election](ospf-dr-bdr.md) | Single-area OSPFv2, router ID, priority, passive interfaces, default route | 3.1, 3.3 | Day 26–28 labs |
| [Wireless: WLC, AP and a WPA2 WLAN](wireless.md) | AP and WLC switch ports, DHCP, WLAN with WPA2-PSK | 1.5, 1.6, 2.2 | Day 58 lab |

!!! warning "About the Packet Tracer files"
    These labs don't ship `.pkt` files yet. Packet Tracer can only save topologies from its own GUI, so build each one from the device list and paste in the starting configs. It takes about five minutes. Once a topology is built, save it as `docs/cert-prep/labs/files/<lab>.pkt` and link it here. Keep each file small: no PDUs, no simulation buffer.

**Packet Tracer device choices** used below: 2911 routers, 2960 switches, PC-PT hosts. In Packet Tracer the 2960s have `Fa0/1–24` and `Gi0/1–2`, and the 2911 has `Gi0/0–2`. If you use different models, adjust the interface names.
