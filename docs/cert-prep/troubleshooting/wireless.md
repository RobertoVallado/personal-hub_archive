---
title: "Troubleshooting: wireless configuration"
description: Steps to build a controller-based WLAN and to diagnose a wireless client that can't connect.
---

# Troubleshooting: wireless configuration

## Building a controller-based WLAN, in order

1. **Wired side first.** Create the VLANs (management, plus one per WLAN), and give each a gateway and a DHCP scope.
2. **WLC uplink = trunk**, carrying the management VLAN and every WLAN VLAN. Often a LAG (static EtherChannel, mode `on`).
3. **Lightweight AP port = access port** in the VLAN the AP uses to reach the WLC, with PoE and PortFast. A FlexConnect AP that switches VLANs locally needs a trunk.
4. **AP discovers and joins the WLC** over CAPWAP: same-subnet broadcast, DHCP option 43, or DNS (`CISCO-CAPWAP-CONTROLLER`).
5. **Dynamic interface** on the WLC for each client VLAN: VLAN ID, IP, gateway, DHCP server.
6. **WLAN**: SSID → mapped to the dynamic interface → Layer 2 security (WPA2/WPA3, Personal = PSK or Enterprise = 802.1X with RADIUS) → enabled.
7. **Client test**: associate, authenticate, get an IP, reach the gateway, resolve names.

## Client can't connect: follow the stages

| Stage | Symptom | Check |
|---|---|---|
| **See** | SSID not visible | WLAN disabled or not broadcast, AP not joined to the WLC, wrong band (client 2.4 GHz only and SSID 5 GHz only), out of range |
| **Associate / authenticate** | Sees the SSID, connection fails | Wrong PSK, security mismatch (WPA3-only vs a WPA2-only client), 802.1X with no reachable RADIUS server, MAC filtering |
| **Address** | Connected, IP is 169.254.x.x or none | Trunk to the WLC missing the VLAN, wrong interface mapping on the WLAN, DHCP scope exhausted, missing DHCP relay (`ip helper-address`) |
| **Reach** | Has an IP, can't reach anything | Wrong gateway in the DHCP scope, gateway subinterface/SVI down, ACL |
| **Names** | IPs work, names don't | DNS server option in DHCP, DNS reachability |
| **Performance** | Slow or dropping | Interference (microwaves, Bluetooth, neighbouring APs on overlapping channels), low signal or SNR, too many clients |

## Client-side commands (v2.0 1.6)

| OS | IP configuration | Wireless details |
|---|---|---|
| Windows | `ipconfig /all` | `netsh wlan show interfaces` |
| macOS | `ifconfig` / `ipconfig getifaddr en0` | Option-click the Wi-Fi icon (RSSI, channel, PHY mode) |
| Linux | `ip addr`, `ip route` | `iw dev wlan0 link`, `nmcli dev wifi` |

## RF reminders

- **2.4 GHz** non-overlapping channels: **1, 6, 11**. **5 GHz**: many more non-overlapping channels, shorter range. **6 GHz** (Wi-Fi 6E/7): the most channels, and WPA3 is required.
- Co-channel and adjacent-channel interference: plan channels so neighbouring APs don't overlap.
- RSSI closer to 0 is stronger (−60 dBm beats −80 dBm). SNR = signal − noise, and higher is better.

Practice: [wireless lab](../labs/wireless.md)
