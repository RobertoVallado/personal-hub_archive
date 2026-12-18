---
title: "Lab: Wireless with a WLC, an AP and a WPA2 WLAN"
description: Switch ports for a controller and a lightweight AP, DHCP for APs and clients, and a WPA2-PSK WLAN mapped to a VLAN.
---

# Lab: Wireless with a WLC, an AP and a WPA2 WLAN

<div class="cp-meta"><span class="cp-tag cp-tag--v2">v2.0 · 1.5, 1.6, 2.2.b</span><span class="cp-tag">~60 min</span></div>

**Watch first:** Jeremy's [Day 58 lesson (Wireless Configuration)](https://www.youtube.com/watch?v=r9o6GFI87go) and [Day 58 Lab](https://www.youtube.com/watch?v=Il8ev78fcqw).

!!! note "What v2.0 expects here"
    v2.0 dropped the old topic "interpret the WLC GUI configuration", but kept **wireless principles and security** (1.5), **troubleshooting wired and wireless clients** (1.6) and **configuring switch ports for controller-based and standalone APs** (2.2.b). So the switch side and the client side matter most. The WLC GUI steps are here because a working WLAN is the best way to understand how the pieces fit.

<div class="cp-lab" data-lab="wireless"></div>

## Topology

```mermaid
flowchart LR
  R1["R1 · gateways + DHCP<br/>Gi0/0.99 10.99.0.1<br/>Gi0/0.10 10.10.0.1"] ---|"trunk 10,99"| SW1["SW1 (2960)"]
  SW1 ---|"Gi0/1 · trunk 10,99"| WLC["WLC-2504<br/>mgmt 10.99.0.10"]
  SW1 ---|"Fa0/1 · access 99"| AP["Lightweight AP<br/>(DHCP in VLAN 99)"]
  AP -. "CAPWAP tunnel to WLC" .- WLC
  AP -. "SSID CORP · WPA2-PSK" .- L1["Laptop · VLAN 10"]
```

| VLAN | Purpose | Subnet | Gateway |
|---|---|---|---|
| 99 | Management: WLC and APs | 10.99.0.0/24 | 10.99.0.1 |
| 10 | Employee WLAN clients | 10.10.0.0/24 | 10.10.0.1 |

Starting configs (R1 subinterfaces with DHCP pools, VLANs on SW1): [wireless-start.txt](files/wireless-start.txt). In Packet Tracer, use the **WLC-2504**, a **LAP-PT** or 3702i AP (lightweight), and a **Laptop-PT** with a wireless NIC (swap the module with the laptop powered off).

## Steps

1. **SW1: the AP port is an access port in the management VLAN.**
    ```text
    interface fa0/1
     switchport mode access
     switchport access vlan 99
     spanning-tree portfast
    ```

    *Why:* a lightweight AP in local mode tunnels client traffic to the WLC inside **CAPWAP**, so it only needs one VLAN: the one it uses to reach the controller. (A FlexConnect or autonomous AP that bridges several VLANs locally would need a trunk instead.) PortFast lets it come up without waiting for STP.

2. **SW1: the WLC port is a trunk** carrying management plus every WLAN's VLAN.
    ```text
    interface gi0/1
     switchport mode trunk
     switchport trunk allowed vlan 10,99
    interface gi0/2
     switchport mode trunk
     switchport trunk allowed vlan 10,99
    ```
    (Gi0/2 goes to R1.) *Why:* the WLC drops each client's traffic onto the VLAN mapped to its WLAN, so it must reach all of them. Real deployments often bundle several WLC ports into a **LAG**, a static EtherChannel (mode `on`).

3. **WLC basic setup.** In Packet Tracer, click the WLC → *Config* → set the **management interface** to 10.99.0.10/24, gateway 10.99.0.1, VLAN 99. Then browse from a PC in VLAN 99 to `https://10.99.0.10` and create the admin user when prompted.

    *Why:* the management interface is the address APs join (CAPWAP) and admins log in to.

4. **Create a dynamic interface for VLAN 10** (*Controller → Interfaces → New*): name `employee`, VLAN 10, IP 10.10.0.10/24, gateway 10.10.0.1, DHCP server 10.10.0.1.

    *Why:* this is how a WLAN gets mapped to a wired VLAN. The WLC also relays DHCP for clients on that interface.

5. **Create the WLAN** (*WLANs → Create New → Go*): profile `CORP`, SSID `CORP`. On *General*, enable it and pick interface `employee`. On *Security → Layer 2*, choose **WPA+WPA2** with **WPA2 policy, AES** encryption, and **PSK** auth key management. Set a passphrase of 8 or more characters. Apply.

    *Why:* WPA2-Personal = PSK for authentication + AES-CCMP for encryption. WPA2-Enterprise would use 802.1X with a RADIUS server instead of a shared key.

6. **Watch the AP join**, then connect the laptop to `CORP` with the passphrase (*Desktop → PC Wireless* in Packet Tracer).

## Verify

- [ ] `show interfaces trunk` on SW1: Gi0/1 and Gi0/2 trunking, 10 and 99 forwarding.
- [ ] `show ip dhcp binding` on R1 shows a lease in 10.99.0.0/24 for the AP.
- [ ] The WLC's *Wireless → Access Points* (or *Monitor*) page lists the AP as joined.
- [ ] The AP's port is an access port in VLAN 99 (`show interfaces fa0/1 switchport`), not a trunk.
- [ ] The laptop associates to `CORP` and gets a 10.10.0.x address (`ipconfig`), with R1 showing that lease too.
- [ ] The laptop pings 10.10.0.1 and 10.99.0.1.
- [ ] You can explain why the AP gets a VLAN 99 address while the laptop behind it gets a VLAN 10 address.

## Break it, fix it

1. Change the passphrase on the WLAN without updating the laptop.

    ??? success "What you should see, and the fix"
        The laptop sees the SSID but fails authentication, gets no IP and keeps retrying. The client side looks like "can see the network, can't connect", which on v2.0 (1.6) points to the **security parameters**. Fix the key on the client.

2. Remove VLAN 10 from the WLC trunk's allowed list.

    ??? success "What you should see, and the fix"
        The laptop associates and authenticates, but never gets an address (it may show 169.254.x.x), because the WLC can't reach VLAN 10's gateway or DHCP. Association fine + no IP points to the wired side: the trunk, the VLAN, or the DHCP scope or relay.

3. Put the AP's switch port in VLAN 10 instead of 99.

    ??? success "What you should see, and the fix"
        The AP gets a 10.10.0.x address but finds no controller to join. There is no broadcast discovery across subnets, and no DHCP option 43 or DNS entry pointing to the WLC, so the SSID never appears. Fix: AP port back in VLAN 99, or give the AP a way to find the WLC.

4. On the WLAN, switch Layer 2 security to WPA2 **Enterprise (802.1X)** without a RADIUS server.

    ??? success "What you should see, and the fix"
        The client is prompted for credentials and authentication can't complete, since there is no RADIUS server to ask. Enterprise mode needs an AAA server configured under *Security → AAA → RADIUS*.
