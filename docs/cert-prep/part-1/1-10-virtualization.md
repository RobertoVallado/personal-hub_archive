---
title: "1.10 Hypervisors, VMs and containers"
description: Type 1 and type 2 hypervisors, how VMs connect to the network through virtual switches, and how containers differ from VMs. Plus VRFs and cloud basics for context.
---

# 1.10 Hypervisors, VMs and containers

<div class="cp-meta"><span class="cp-tag cp-tag--v2">v2.0 · 1.2</span><span class="cp-tag">Part 1</span></div>

!!! tip "Watch first: Jeremy's IT Lab"
    - [Day 54 (part 1): Virtualization & Cloud](https://www.youtube.com/watch?v=_S3greGajJA)
    - [Day 54 (part 2): Containers](https://www.youtube.com/watch?v=K731pAS22Aw)
    - [Day 54 (part 3): VRF](https://www.youtube.com/watch?v=Ge4644KUvh4)
    - [Day 54 Lab: Oracle VirtualBox](https://www.youtube.com/watch?v=swqADfQk2jM)

v2.0 topic 1.2 is **hypervisors, VMs and containers**. Most servers a network serves are now virtual, and the network team needs to know where their traffic enters and leaves the physical network. VRFs and cloud models are in Jeremy's Day 54 videos too; they get a short section here as context.

## Why virtualise

A physical server running one application typically uses a small fraction of its CPU and memory. **Virtualisation** runs many isolated operating systems on one physical machine, each in a **virtual machine (VM)**. The benefits: better hardware utilisation, faster provisioning (minutes instead of weeks), snapshots and easy recovery, and moving workloads between hosts without downtime.

## Hypervisors

The **hypervisor** (also called the VMM, virtual machine monitor) shares the physical CPU, memory, storage and network among the VMs and keeps them isolated from each other.

| | Type 1: bare metal | Type 2: hosted |
|---|---|---|
| Runs on | Directly on the hardware | On top of a normal operating system |
| Examples | VMware ESXi, Microsoft Hyper-V, KVM, Xen | Oracle VirtualBox, VMware Workstation |
| Used for | Data centres and production servers | Labs, desktops, testing |
| Overhead | Low | Higher: every request goes through the host OS |

If an exam question says "installed directly on the server hardware", the answer is Type 1. "Runs as an application on a laptop's OS" means Type 2.

## How VMs reach the network

Each VM has one or more **virtual NICs (vNICs)**, each with its own MAC address. The vNICs connect to a **virtual switch (vSwitch)** inside the hypervisor, and the vSwitch uses the host's **physical NICs** as uplinks to the real network.

```mermaid
flowchart LR
  subgraph Host["Physical server (hypervisor)"]
    VM1["VM1 · vNIC<br/>VLAN 10"] --- VS{{vSwitch}}
    VM2["VM2 · vNIC<br/>VLAN 20"] --- VS
    VM3["VM3 · vNIC<br/>VLAN 10"] --- VS
  end
  VS ===|"physical NIC<br/>802.1Q trunk"| SW[Access switch]
```

What this means for the network:

- The vSwitch behaves like a Layer 2 switch. It can place each VM in a **VLAN** and tag frames on its uplink, so the physical switch port facing the server is usually an **802.1Q trunk** carrying several VLANs (Part 2).
- Traffic between two VMs in the same VLAN on the same host **never touches the physical network**. You won't see it on the physical switch.
- One physical port can carry many MAC addresses, one per vNIC, which matters for port security limits.
- When a VM moves to another host, its MAC appears on a different physical switch port; the switches relearn it (chapter 1.5).

## Containers

A **container** packages an application with its libraries and dependencies and runs it as an isolated process. Unlike a VM, it does not include a full guest operating system: all containers on a host **share the host OS kernel**.

| | Virtual machine | Container |
|---|---|---|
| Contains | A full guest OS + application | Application + libraries only |
| Isolation boundary | Hypervisor (hardware level) | Host kernel (OS level) |
| Size | Gigabytes | Megabytes |
| Start time | Minutes | Seconds or less |
| Runs on | A hypervisor | A **container engine** (e.g. Docker, containerd) |
| OS flexibility | Any guest OS | Same kernel type as the host (Linux containers need a Linux kernel) |

At scale, an **orchestrator** such as **Kubernetes** or Docker Swarm places containers on hosts, restarts failed ones and scales them up and down. Containers suit **microservices**: an application split into many small services that are each deployed independently.

Containers and VMs are often combined: containers running inside VMs in a cloud.

## Context: VRF

A **VRF** (Virtual Routing and Forwarding) splits one physical router into several independent **routing tables**. Each interface belongs to one VRF, and traffic in one VRF can't reach another unless you configure leaking between them. Overlapping IP addresses can exist in different VRFs on the same router, which is how service providers keep customers apart. VRF-lite is VRF without MPLS, common in enterprises.

```text
R1(config)# vrf definition CUSTOMER-A
R1(config-vrf)# address-family ipv4
R1(config)# interface g0/1
R1(config-if)# vrf forwarding CUSTOMER-A
R1(config-if)# ip address 10.0.0.1 255.255.255.0
R1# show ip route vrf CUSTOMER-A
```

Assigning an interface to a VRF **removes its IP address**, so set the VRF first and the address after.

## Context: cloud models

Cloud computing is virtualisation offered as a service. The standard definitions describe **service models** by how much the provider manages:

| Model | Provider manages | You manage | Example |
|---|---|---|---|
| IaaS | Hardware, virtualisation | OS, runtime, application | Virtual servers |
| PaaS | Everything up to the runtime | Application and data | Managed application platforms |
| SaaS | Everything | Just use it (and your data) | Web mail, office suites |

**Deployment models**: public (shared provider), private (one organisation), community (a group with shared needs) and hybrid (a mix). Connecting to a public cloud can be over the internet (VPN) or a private WAN link.

## Summary

| Topic | Remember |
|---|---|
| Type 1 hypervisor | Bare metal: ESXi, Hyper-V, KVM |
| Type 2 hypervisor | On a host OS: VirtualBox, VMware Workstation |
| VM networking | vNIC → vSwitch → physical NIC (often an 802.1Q trunk) |
| Same-host, same-VLAN VM traffic | Stays inside the vSwitch |
| Container vs VM | Shares the host kernel; lighter and faster to start |
| Orchestration | Kubernetes, Docker Swarm |
| VRF | Separate routing tables on one router; overlapping addresses allowed |

<div class="cp-quiz" data-quiz="1.10"></div>

<div class="cp-chapter-end" data-chapter="1.10"></div>
