---
title: "1.11 Wireless principles"
description: RF basics, 802.11 standards and bands, non-overlapping channels, service sets and SSIDs, and wireless security from WEP to WPA3.
---

# 1.11 Wireless principles

<div class="cp-meta"><span class="cp-tag cp-tag--v2">v2.0 · 1.5</span><span class="cp-tag">Part 1</span></div>

!!! tip "Watch first: Jeremy's IT Lab"
    - [Day 55: Wireless Fundamentals](https://www.youtube.com/watch?v=zuYiktLqNYQ)
    - [Day 57: Wireless Security](https://www.youtube.com/watch?v=wHXKo9So5y8)

v2.0 topic 1.5 covers **wireless principles**: non-overlapping channels, SSIDs, RF and encryption. Wireless architectures and AP modes (Day 56) and WLC configuration (Day 58) belong to Part 2, and the [wireless lab](../labs/wireless.md) puts them all together.

## Why wireless is different

Wi-Fi is defined by the **IEEE 802.11** standards. Compared with switched Ethernet:

- All devices on a channel **share the medium**, like a hub. Only one can transmit at a time, so Wi-Fi is effectively **half duplex**.
- Collisions can't be detected while transmitting, so 802.11 uses **CSMA/CA** (collision *avoidance*): listen, wait a random backoff, send, and expect an acknowledgement for every frame. A missing ACK means retransmit.
- The signal is affected by the environment, can be received by anyone in range, and must comply with regional rules on frequencies and power.

## RF basics

Radio waves are described by their **frequency** (cycles per second, Hz) and **amplitude** (strength). A higher frequency means a shorter wavelength, more data capacity and less range through obstacles.

What happens to a signal on its way:

| Effect | What happens | Typical cause |
|---|---|---|
| **Absorption** | Energy is absorbed, weakening the signal | Walls, water, people |
| **Reflection** | Bounces off a surface | Metal, glass |
| **Refraction** | Bends when passing between media | Glass, air of different density |
| **Diffraction** | Bends around an obstacle, leaving an RF shadow behind it | Pillars, corners |
| **Scattering** | Spreads in many directions | Dust, uneven surfaces |

Signal strength is measured in **dBm**: 0 dBm = 1 mW, and the values are negative for received signals. −30 dBm is excellent and −90 dBm barely usable. **RSSI** is the received signal strength. **SNR** (signal-to-noise ratio, in dB) is the difference between the signal and the background noise. A higher SNR allows faster data rates.

## Bands and channels

| Band | Channels | Notes |
|---|---|---|
| **2.4 GHz** | 1–11 (US), 1–13 (most of the rest of the world) | Longer range, crowded. Channels are 5 MHz apart but 22 MHz wide, so they overlap |
| **5 GHz** | Many 20 MHz channels, which can be bonded to 40/80/160 MHz | Shorter range, much less interference |
| **6 GHz** | Wi-Fi 6E and later | Wide, clean spectrum; requires WPA3 |

In 2.4 GHz, the only **non-overlapping channels** are **1, 6 and 11**. Neighbouring APs should use different ones in a honeycomb pattern so that no two adjacent cells share a channel. In 5 GHz, the 20 MHz channels don't overlap, so there are many more to choose from.

## The 802.11 standards

| Standard | Wi-Fi name | Band(s) | Max data rate |
|---|---|---|---|
| 802.11b | — | 2.4 GHz | 11 Mbit/s |
| 802.11a | — | 5 GHz | 54 Mbit/s |
| 802.11g | — | 2.4 GHz | 54 Mbit/s |
| 802.11n | Wi-Fi 4 | 2.4 / 5 GHz | 600 Mbit/s |
| 802.11ac | Wi-Fi 5 | 5 GHz | ~6.9 Gbit/s |
| 802.11ax | Wi-Fi 6 / 6E | 2.4 / 5 / 6 GHz (6E) | ~9.6 Gbit/s |
| 802.11be | Wi-Fi 7 | 2.4 / 5 / 6 GHz | Higher still, with 320 MHz channels |

The maximums are theoretical. Real throughput is roughly half or less, shared among all clients on the channel.

## Service sets and SSIDs

| Term | Meaning |
|---|---|
| **SSID** | The network name clients see. It doesn't have to be unique |
| **BSS** | One AP and its associated clients |
| **BSSID** | The AP radio's MAC address that identifies a BSS. Unique |
| **ESS** | Several APs sharing one SSID, connected by a wired network, so clients can **roam** between them |
| **IBSS** | Ad hoc: devices connected directly, without an AP |
| **Mesh** | APs connected to each other over wireless backhaul instead of cables |
| **DS** (distribution system) | The wired network the APs connect to, where each SSID maps to a VLAN |

An AP can advertise several SSIDs, such as "Corp" and "Guest", each with its own BSSID and usually its own VLAN on the wired side. Hiding the SSID (not broadcasting it in beacons) is **not** a security measure: it still appears in probe requests and responses.

APs can also act as a **repeater** (extending another AP's coverage), a **workgroup bridge** (giving wired devices wireless uplink) or an **outdoor bridge** (linking buildings).

## Wireless security

Anyone in range can capture wireless frames, so security has three jobs: **authentication** (only allowed clients join), **encryption** (frames can't be read) and **integrity** (frames can't be altered undetected).

| Generation | Encryption / integrity | Status |
|---|---|---|
| WEP | RC4 | **Broken**, crackable in minutes. Never use |
| WPA | TKIP (RC4-based, interim fix) | Deprecated |
| **WPA2** | **AES-CCMP** | The long-time standard; still common |
| **WPA3** | **AES-GCMP** (and CCMP), with **PMF** required | Current; required for 6 GHz |

Each WPA generation comes in two authentication modes:

| Mode | How clients authenticate | Used for |
|---|---|---|
| **Personal** | A shared passphrase. WPA2 uses **PSK**; WPA3 uses **SAE**, which resists offline dictionary attacks | Homes, small offices |
| **Enterprise** | **802.1X** with **EAP** and a **RADIUS** server; each user has their own credentials | Organisations |

In 802.1X there are three roles: the **supplicant** (the client), the **authenticator** (the AP or WLC) and the **authentication server** (RADIUS). Common EAP methods are **EAP-TLS** (certificates on both sides, the strongest), **PEAP** (server certificate, then username and password inside a TLS tunnel), **EAP-FAST** (Cisco, uses a PAC instead of certificates) and LEAP (old Cisco, insecure).

WPA3 also adds **forward secrecy** (capturing traffic now and learning the password later doesn't decrypt it) and **PMF** (protected management frames, which stop forged disassociation attacks).

## Summary

| Topic | Remember |
|---|---|
| Medium access | Half duplex, **CSMA/CA**, every frame acknowledged |
| 2.4 GHz non-overlapping | **1, 6, 11** |
| 5 GHz | Shorter range, many non-overlapping channels |
| Standards | n = Wi-Fi 4, ac = Wi-Fi 5, ax = Wi-Fi 6/6E, be = Wi-Fi 7 |
| SSID / BSSID | Name / the AP radio's MAC |
| BSS / ESS / IBSS | One AP / several APs, same SSID, roaming / ad hoc |
| WPA2 / WPA3 | AES-CCMP / GCMP, SAE, PMF required |
| Personal vs Enterprise | Passphrase vs 802.1X with RADIUS |
| 802.1X roles | Supplicant, authenticator, authentication server |

<div class="cp-quiz" data-quiz="1.11"></div>

<div class="cp-chapter-end" data-chapter="1.11"></div>
