---
title: "1.12 Client connectivity and DHCPv4"
description: How DHCP hands out addresses, relaying it across subnets, configuring IOS as server and client, and a method for troubleshooting wired and wireless clients.
---

# 1.12 Client connectivity and DHCPv4

<div class="cp-meta"><span class="cp-tag cp-tag--v2">v2.0 · 1.6, 1.7</span><span class="cp-tag">Part 1</span></div>

!!! tip "Watch first: Jeremy's IT Lab"
    - [Day 39: DHCP](https://www.youtube.com/watch?v=hzkleGAC2_Y) and the [Day 39 Lab: DHCP](https://www.youtube.com/watch?v=cgMsoIQB9Wk)

Two v2.0 topics meet here: 1.6, **troubleshoot wired and wireless client connectivity**, and 1.7, **troubleshoot DHCPv4**. Most "the user can't get online" problems turn out to be one of the things in this chapter, so it ends Part 1 by pulling the earlier chapters together.

## What DHCP gives a client

A DHCP server leases a client an **IP address and mask**, a **default gateway**, one or more **DNS servers** and usually a domain name, for a fixed **lease time**. The client renews the lease before it expires: it tries at 50% of the lease (T1), and again at 87.5% (T2).

DHCP uses **UDP**: the server listens on port **67** and the client on **68**.

## The DORA exchange

```mermaid
sequenceDiagram
  participant C as Client (no address yet)
  participant S as DHCP server
  C->>S: DISCOVER: broadcast, src 0.0.0.0 → 255.255.255.255
  S->>C: OFFER: "you can have 10.0.10.21"
  C->>S: REQUEST: broadcast, "I accept 10.0.10.21 from this server"
  S->>C: ACK: confirmed, with gateway, DNS and lease time
```

- **Discover** and **Request** are broadcasts. The client has no address yet, and the Request is broadcast so that any *other* servers that made offers know they weren't chosen.
- **Offer** and **ACK** are broadcast or unicast, depending on the *broadcast flag* the client sets.
- Other messages: **Release** (the client gives the address back), **Decline** (the offered address is already in use) and **NAK** (the server refuses a request, for example after the client moves subnets).

## DHCP relay

Discover is a broadcast, and **routers don't forward broadcasts**. If the server is on another subnet, as it usually is in an enterprise, the router interface facing the clients must **relay** the request:

```text
R1(config)# interface g0/1
R1(config-if)# ip helper-address 10.99.0.10
```

The router turns the broadcast into a **unicast** to the server and fills in the **giaddr** field with its own interface address. The server uses giaddr to pick the right pool, and replies to the relay, which forwards the answer to the client.

The helper address goes on the interface **where the clients are**, not on the interface towards the server.

## IOS as a DHCP server

```text
R1(config)# ip dhcp excluded-address 10.0.10.1 10.0.10.10
R1(config)# ip dhcp pool VLAN10
R1(dhcp-config)# network 10.0.10.0 255.255.255.0
R1(dhcp-config)# default-router 10.0.10.1
R1(dhcp-config)# dns-server 10.99.0.53
R1(dhcp-config)# domain-name lab.local
R1(dhcp-config)# lease 0 8
R1# show ip dhcp binding
R1# show ip dhcp pool
R1# show ip dhcp conflict
```

- **Excluded addresses** are set globally, **outside** the pool, and protect static addresses such as the gateway and printers.
- `lease 0 8` = 0 days, 8 hours. The default is 1 day.
- `show ip dhcp conflict` lists addresses the server found already in use when it checked them with a ping before leasing.

### IOS as a DHCP client

```text
R2(config)# interface g0/0
R2(config-if)# ip address dhcp
R2(config-if)# no shutdown
```

This is common on a small office router's internet-facing interface.

## Checking a client

| OS | Show settings | Get a new lease |
|---|---|---|
| Windows | `ipconfig /all` | `ipconfig /release`, then `ipconfig /renew` |
| Linux | `ip addr`, `ip route`, `resolvectl status` | `dhclient -r` then `dhclient` (or the network manager) |
| macOS | `ifconfig`, `netstat -rn`, `scutil --dns` | Renew the DHCP lease in network settings |

A client showing **169.254.x.x** (APIPA) **never received an answer** from a DHCP server.

## Troubleshooting DHCPv4

| Symptom | Likely cause |
|---|---|
| Clients on one VLAN get APIPA; others are fine | `ip helper-address` missing or wrong on that VLAN's gateway interface |
| Clients get an address from the wrong range | A **rogue DHCP server** (someone's home router) answered first. DHCP snooping prevents this (Part 4) |
| New clients get nothing, existing ones are fine | **Pool exhausted**: too many clients, or leases too long for a guest network |
| `%DHCPD-4-PING_CONFLICT` or entries in `show ip dhcp conflict` | Static devices using addresses inside the pool. Exclude them |
| Clients get an address but can't leave the subnet | Wrong `default-router` in the pool |
| Clients reach IP addresses but not names | Wrong or missing `dns-server` |
| Relay configured but still no address | No route from the server back to the relay's giaddr subnet; an ACL or firewall blocking UDP 67/68 |

## Troubleshooting a client end to end

Work up the layers (chapter 1.3) and stop at the first failure.

**Wired client:**

1. **Link**: is the NIC connected and the switch port up/up? Not err-disabled? Duplex OK (chapter 1.2)?
2. **VLAN**: is the port in the right access VLAN? Does the switch learn the MAC on that port (chapter 1.5)?
3. **Address**: valid address, mask and gateway, or APIPA? (chapters 1.8 and DHCP above)
4. **Gateway**: `ping` the default gateway.
5. **Beyond**: `ping` a remote IP, then a name. If the IP works and the name doesn't, it's DNS.
6. **Path**: `tracert` / `traceroute` shows where it stops.

**Wireless client:** the same steps from 3 onward, but the first two become:

1. **Association**: is the client seeing the right SSID, on a band and channel it supports? Is the signal strong enough (RSSI) and the SNR acceptable (chapter 1.11)?
2. **Authentication**: wrong passphrase, expired credentials or certificate, or a WPA2-only client on a WPA3-only WLAN. The WLC's client details show where joining stops.

Then check that the WLAN maps to the right VLAN, because that decides which DHCP scope the client lands in.

## Summary

| Topic | Remember |
|---|---|
| DORA | Discover, Offer, Request, ACK |
| Ports | Server UDP 67, client UDP 68 |
| Relay | `ip helper-address` on the **client-facing** interface; giaddr selects the pool |
| Excluded addresses | Global command, outside the pool |
| APIPA 169.254/16 | No DHCP answer at all |
| Pool exhausted | New clients fail, existing leases keep working |
| Rogue server | Wrong addresses or gateway; DHCP snooping prevents it |
| Client method | Link → VLAN (or association, then authentication) → address → gateway → remote IP → name |

<div class="cp-quiz" data-quiz="1.12"></div>

<div class="cp-chapter-end" data-chapter="1.12"></div>
