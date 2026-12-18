---
title: Command cheat sheet
description: The IOS commands that matter for the exam, grouped by topic, with what each one is for. Prints cleanly.
---

# Command cheat sheet

<div class="cp-print-bar cp-ui"><button type="button" class="cp-btn" onclick="window.print()">Print this page</button> <span class="cp-muted">Printing hides the site header, navigation and footer and keeps each table on one page where it fits.</span></div>

The commands below are grouped by what you are doing, not by mode. The prompt column shows where each one runs: `#` is privileged EXEC, `(config)` is global configuration, `(config-if)` is interface configuration and so on. Any `show` command also works in configuration mode with `do` in front of it.

Abbreviations are fine on the exam and in the [config exercises](../practice/config.md), as long as they are unambiguous: `sh ip int br`, `conf t`, `int g0/1`.

## Basics and device access

| Prompt | Command | What it does |
|---|---|---|
| `>` | `enable` | Go to privileged EXEC (`#`). |
| `#` | `configure terminal` | Go to global configuration. |
| `(config)` | `hostname R1` | Name the device; the prompt changes immediately. |
| `(config)` | `enable secret <pw>` | Password for `enable`, stored as a hash. It beats `enable password` if both exist. |
| `(config)` | `service password-encryption` | Obscures plain-text passwords in the config (weak type 7, not real security). |
| `(config)` | `banner motd #text#` | Message shown before login. |
| `(config)` | `no ip domain-lookup` | Stops a mistyped word being treated as a hostname to resolve. |
| `(config-line)` | `logging synchronous` | Log messages no longer break up the line you are typing. |
| `(config-line)` | `exec-timeout 10 0` | Log out an idle session after 10 minutes. |
| `#` | `copy running-config startup-config` | Save. `write memory` does the same. |
| `#` | `show running-config` / `show startup-config` | Current config in RAM / saved config in NVRAM. |
| `#` | `show version` | IOS version, uptime, config register, interface count. |
| `#` | `reload` | Restart; anything unsaved is lost. |

## SSH and management access

| Prompt | Command | What it does |
|---|---|---|
| `(config)` | `ip domain name lab.local` | Needed before keys can be generated. |
| `(config)` | `crypto key generate rsa modulus 2048` | Creates the key pair. 768 bits or more is required for SSHv2. |
| `(config)` | `ip ssh version 2` | Refuse SSHv1. |
| `(config)` | `username admin secret <pw>` | Local account used by `login local`. |
| `(config)` | `line vty 0 15` | Enter the virtual terminal lines. |
| `(config-line)` | `login local` | Authenticate against the local user database. |
| `(config-line)` | `transport input ssh` | Allow SSH only, no Telnet. |
| `(config-line)` | `access-class 10 in` | Limit which source addresses may open a session. |
| `(config)` | `interface vlan 1` + `ip address …` + `no shutdown` | Management address on a switch (an SVI). |
| `(config)` | `ip default-gateway 10.0.0.1` | Gateway for a Layer 2 switch's own traffic. |
| `#` | `show ip ssh` / `show ssh` | SSH version and active sessions. |
| `(config)` | `ip scp server enable` | Lets the device act as an SCP server for file transfers. |

## Interfaces

| Prompt | Command | What it does |
|---|---|---|
| `(config)` | `interface g0/1` | Enter one interface. |
| `(config)` | `interface range g0/1 - 4` | Configure several at once. |
| `(config-if)` | `ip address 10.1.1.1 255.255.255.0` | IPv4 address. |
| `(config-if)` | `no shutdown` | Enable. Router interfaces start shut down, switch ports do not. |
| `(config-if)` | `description To SW2` | Free-text label; shows in `show interfaces description`. |
| `(config-if)` | `speed 100` / `duplex full` | Fix speed or duplex. Hard-coding one side and not the other invites a duplex mismatch. |
| `#` | `show ip interface brief` | One line per interface: IP, status, protocol. Start here. |
| `#` | `show interfaces g0/1` | Counters: input errors, CRC, runts, giants, collisions, late collisions. |
| `#` | `show interfaces status` | Switch view: VLAN, duplex, speed, connected or not. |
| `#` | `show interfaces description` | Status plus the descriptions you set. |

**Status pairs:** `up/up` working · `administratively down/down` shut down · `down/down` cable or other end · `up/down` Layer 2 problem (encapsulation, keepalives).

## VLANs and trunks

| Prompt | Command | What it does |
|---|---|---|
| `(config)` | `vlan 10` + `name USERS` | Create and name a VLAN. |
| `(config-if)` | `switchport mode access` | Make the port an access port. |
| `(config-if)` | `switchport access vlan 10` | Put it in VLAN 10 (creates the VLAN if missing). |
| `(config-if)` | `switchport voice vlan 20` | Extra tagged VLAN for an IP phone. |
| `(config-if)` | `switchport trunk encapsulation dot1q` | Needed first on switches that also support ISL. |
| `(config-if)` | `switchport mode trunk` | Static trunk. |
| `(config-if)` | `switchport trunk allowed vlan 10,20` | Replace the allowed list. Use `add` or `remove` to change it instead. |
| `(config-if)` | `switchport trunk native vlan 99` | Untagged VLAN. Must match on both ends. |
| `(config-if)` | `switchport nonegotiate` | Stop sending DTP. |
| `#` | `show vlan brief` | VLANs and their access ports (trunks are not listed). |
| `#` | `show interfaces trunk` | Trunk ports, native VLAN, allowed and active VLANs. |
| `#` | `show interfaces g0/1 switchport` | Admin and operational mode, DTP, access and native VLAN. |

**Router on a stick:** `interface g0/0.10` → `encapsulation dot1q 10` → `ip address …`. Add `native` to the encapsulation line for the untagged VLAN.

**Layer 3 switch:** `ip routing`, then `interface vlan 10` with an address and `no shutdown`. A routed port is `no switchport` plus an address.

## Spanning tree

| Prompt | Command | What it does |
|---|---|---|
| `(config)` | `spanning-tree mode rapid-pvst` | Rapid PVST+ instead of classic PVST+. |
| `(config)` | `spanning-tree vlan 10 root primary` | Sets priority to 24576, or 4096 below the current root if that is not enough. |
| `(config)` | `spanning-tree vlan 10 priority 4096` | Set priority directly; multiples of 4096 only. |
| `(config-if)` | `spanning-tree portfast` | Skip listening/learning on an access port. |
| `(config)` | `spanning-tree portfast default` | PortFast on every access port. |
| `(config-if)` | `spanning-tree bpduguard enable` | Err-disable the port if a BPDU arrives. |
| `(config-if)` | `spanning-tree vlan 10 cost 4` / `port-priority 64` | Influence root port and designated port choice. |
| `#` | `show spanning-tree vlan 10` | Root ID, local bridge ID, each port's role, state and cost. |
| `#` | `show spanning-tree summary` | Mode and which features are on globally. |

How the root and port roles are chosen is drawn out step by step on [Diagrams](diagrams.md#stp-root-bridge-and-port-roles).

## EtherChannel

| Prompt | Command | What it does |
|---|---|---|
| `(config-if-range)` | `channel-group 1 mode active` | LACP, actively negotiates (`passive` waits). |
| `(config-if-range)` | `channel-group 1 mode desirable` | PAgP, actively negotiates (`auto` waits). |
| `(config-if-range)` | `channel-group 1 mode on` | No negotiation; both ends must be `on`. |
| `(config)` | `port-channel load-balance src-dst-ip` | Which header fields pick the member link. |
| `#` | `show etherchannel summary` | Look for `SU`/`RU` on the bundle and `P` on members. |

Members must match in speed, duplex, mode (access or trunk), access VLAN or allowed VLANs and native VLAN.

## Static routing

| Prompt | Command | What it does |
|---|---|---|
| `(config)` | `ip route 10.2.0.0 255.255.0.0 192.168.1.2` | Static route via a next-hop address. |
| `(config)` | `ip route 10.2.0.0 255.255.0.0 g0/0` | Directly attached static route (exit interface only). |
| `(config)` | `ip route 0.0.0.0 0.0.0.0 203.0.113.1` | Default route. |
| `(config)` | `ip route … 192.168.9.2 200` | Floating static: AD 200 keeps it out of the table until the main route disappears. |
| `(config)` | `ipv6 unicast-routing` | Required before a router forwards IPv6. |
| `(config)` | `ipv6 route ::/0 2001:db8:0:1::2` | IPv6 default route. |
| `#` | `show ip route` / `show ip route static` | Routing table, or only the static entries. |
| `#` | `show ip route 10.2.3.4` | Which entry a specific destination would use. |

## OSPF

| Prompt | Command | What it does |
|---|---|---|
| `(config)` | `router ospf 1` | Start process 1 (local number, need not match neighbours). |
| `(config-router)` | `router-id 1.1.1.1` | Fix the RID. Takes effect after `clear ip ospf process`. |
| `(config-router)` | `network 10.0.0.0 0.0.0.255 area 0` | Enable OSPF on interfaces inside this range. |
| `(config-if)` | `ip ospf 1 area 0` | Enable OSPF directly on the interface instead. |
| `(config-router)` | `passive-interface g0/1` | Advertise the subnet, send no hellos. |
| `(config-router)` | `default-information originate` | Advertise this router's default route. |
| `(config-router)` | `auto-cost reference-bandwidth 100000` | Make cost meaningful above 100 Mbit/s. Set on every router. |
| `(config-if)` | `ip ospf priority 0` | Never become DR or BDR on this segment. |
| `(config-if)` | `ip ospf cost 10` | Override the calculated cost. |
| `(config-if)` | `ip ospf network point-to-point` | No DR/BDR election on a two-router link. |
| `#` | `show ip ospf neighbor` | Neighbour state and role: `FULL/DR`, `FULL/BDR`, `2WAY/DROTHER`. |
| `#` | `show ip ospf interface brief` | Per interface: area, cost, state, neighbour count. |
| `#` | `show ip protocols` | RID, networks, passive interfaces, AD. |
| `#` | `clear ip ospf process` | Restart OSPF (needed after a RID change). |

**Neighbour checklist:** same subnet and mask · same area · same hello and dead timers · matching authentication · unique router IDs · same MTU · not passive · not both priority 0 on a broadcast segment.

**OSPFv3:** `ipv6 router ospf 1` + `router-id …`, then `ipv6 ospf 1 area 0` on each interface; check with `show ipv6 ospf neighbor`.

The DR/BDR election is drawn out on [Diagrams](diagrams.md#ospf-drbdr-election).

## First-hop redundancy (HSRP)

| Prompt | Command | What it does |
|---|---|---|
| `(config-if)` | `standby 1 ip 10.0.0.254` | Virtual gateway address for group 1. |
| `(config-if)` | `standby 1 priority 110` | Higher wins (default 100). |
| `(config-if)` | `standby 1 preempt` | Take the active role back when this router returns. |
| `(config-if)` | `standby version 2` | HSRPv2 (needed for IPv6 and groups above 255). |
| `#` | `show standby brief` | Group, priority, state, active and standby router. |

## IP services

| Prompt | Command | What it does |
|---|---|---|
| `(config)` | `ip dhcp excluded-address 10.0.0.1 10.0.0.10` | Addresses the server must not hand out. |
| `(config)` | `ip dhcp pool LAN` + `network …` + `default-router …` + `dns-server …` | Router as DHCP server. |
| `(config-if)` | `ip helper-address 10.9.9.9` | Relay DHCP broadcasts to a server on another subnet. |
| `(config-if)` | `ip address dhcp` | Interface as DHCP client. |
| `#` | `show ip dhcp binding` | Leases the server has given out. |
| `(config-if)` | `ip nat inside` / `ip nat outside` | Mark the two sides for NAT. |
| `(config)` | `ip nat inside source static 10.0.0.5 203.0.113.5` | One-to-one static NAT. |
| `(config)` | `ip nat inside source list 1 interface g0/1 overload` | PAT using the outside interface's address. |
| `#` | `show ip nat translations` | Current translation table. |
| `(config)` | `ntp server 10.9.9.1` | Sync the clock. `ntp master` makes the device a source. |
| `#` | `show ntp associations` / `show clock detail` | Is it synced, and from where. |
| `(config)` | `logging host 10.9.9.2` + `logging trap warnings` | Send syslog at severity 4 and more severe. |
| `(config)` | `snmp-server community <str> ro` | SNMPv2c read-only community (prefer SNMPv3). |
| `(config)` | `ip dns server` / `ip name-server 8.8.8.8` | Device as DNS server / DNS resolver used by the device. |
| `(config)` | `cdp run` / `lldp run` | Enable CDP (on by default) / LLDP (off by default). |
| `#` | `show cdp neighbors detail` / `show lldp neighbors detail` | Neighbour device, port and management IP. |

**Syslog levels:** 0 emergency · 1 alert · 2 critical · 3 error · 4 warning · 5 notice · 6 informational · 7 debug.

## Security

| Prompt | Command | What it does |
|---|---|---|
| `(config)` | `access-list 10 permit 10.0.0.0 0.0.0.255` | Standard numbered ACL (1–99): source only. |
| `(config)` | `ip access-list extended WEB` | Named extended ACL: protocol, source, destination, ports. |
| `(config-ext-nacl)` | `permit tcp any host 10.0.0.80 eq 443` | One extended entry. |
| `(config-if)` | `ip access-group WEB in` | Apply to an interface in one direction. |
| `#` | `show access-lists` | Entries with match counters. |
| `(config-if)` | `switchport port-security` | Enable port security (access or static trunk ports only). |
| `(config-if)` | `switchport port-security maximum 2` | How many MAC addresses are allowed. |
| `(config-if)` | `switchport port-security mac-address sticky` | Learn and save the allowed addresses. |
| `(config-if)` | `switchport port-security violation restrict` | `shutdown` (default), `restrict` or `protect`. |
| `#` | `show port-security interface g0/1` | Status, violation count, last source MAC. |
| `(config-if)` | `shutdown` then `no shutdown` | Recover an err-disabled port. |
| `(config)` | `errdisable recovery cause psecure-violation` | Recover automatically after a timer. |
| `(config)` | `ip dhcp snooping` + `ip dhcp snooping vlan 10` | DHCP snooping, globally and per VLAN. |
| `(config-if)` | `ip dhcp snooping trust` | Uplink towards the real DHCP server. |
| `(config)` | `ip arp inspection vlan 10` | Dynamic ARP inspection, using the snooping table. |
| `(config-if)` | `ip arp inspection trust` | Skip DAI on trusted uplinks. |
| `(config-if)` | `storm-control broadcast level 5.00` | Drop broadcast traffic above 5 % of the link. |

**Wildcard masks** are the inverse of the subnet mask: `/24` → `0.0.0.255`, `/30` → `0.0.0.3`. `host 10.0.0.5` means `10.0.0.5 0.0.0.0`; `any` means `0.0.0.0 255.255.255.255`. Every ACL ends with an invisible `deny any`.

## IPv6

| Prompt | Command | What it does |
|---|---|---|
| `(config-if)` | `ipv6 address 2001:db8:1::1/64` | Static global unicast address. |
| `(config-if)` | `ipv6 address 2001:db8:1::/64 eui-64` | Interface ID built from the MAC address. |
| `(config-if)` | `ipv6 address autoconfig` | SLAAC client. |
| `(config-if)` | `ipv6 address fe80::1 link-local` | Fixed link-local address (easier to read in tables). |
| `#` | `show ipv6 interface brief` | Link-local and global addresses per interface. |
| `#` | `show ipv6 route` / `show ipv6 neighbors` | Routing table / neighbour cache (the IPv6 ARP table). |

## Wireless (WLC GUI terms)

| Where | Setting | What it does |
|---|---|---|
| WLANs | Profile name, SSID, WLAN ID | Create the WLAN and the name clients see. |
| WLANs → General | Interface / interface group | Which dynamic interface (VLAN) client traffic uses. |
| WLANs → Security → Layer 2 | WPA2/WPA3 + PSK or 802.1X | Encryption and how clients authenticate. |
| Controller → Interfaces | Dynamic interface | Maps a VLAN and gateway to the WLC. |
| Management → HTTP-HTTPS / SSH | Enable or disable | Which management protocols the WLC accepts. |
| AP modes | Local, FlexConnect, Sniffer, Monitor, Bridge | What the AP does with client traffic and the radio. |

## Troubleshooting toolkit

| Prompt | Command | What it does |
|---|---|---|
| `#` | `ping 10.0.0.1 source g0/1` | Test reachability from a chosen interface. |
| `#` | `traceroute 10.9.9.9` | Hop-by-hop path. |
| `#` | `show arp` / `show mac address-table` | IP-to-MAC entries / which port a MAC was learned on. |
| `#` | `show logging` | Buffered log messages. |
| `#` | `show running-config | section ospf` | Only the matching part of the config. Also `| include` and `| begin`. |
| `#` | `debug ip ospf adj` / `undebug all` | Watch adjacency events / stop every debug. |
| `#` | `terminal monitor` | Show logs and debug output in an SSH session. |

Structured checklists live in [Troubleshooting](../troubleshooting/ospf-adjacency.md); the commands above are the toolkit those checklists use.
