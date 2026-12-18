---
title: "Lab: OSPF and the DR/BDR election"
description: Four routers on one Ethernet segment; control the DR/BDR election, use passive interfaces and share a default route.
---

# Lab: OSPF and the DR/BDR election

<div class="cp-meta"><span class="cp-tag cp-tag--v2">v2.0 · 3.1, 3.3</span><span class="cp-tag">~60 min</span></div>

**Watch first:** Jeremy's [Day 26 Lab](https://www.youtube.com/watch?v=LeLRWjfylcs), [Day 27 Lab](https://www.youtube.com/watch?v=UEyQW-EcnY8) and [Day 28 Lab](https://www.youtube.com/watch?v=Goekjm3bK5o).

<div class="cp-lab" data-lab="ospf-dr-bdr"></div>

## Topology

```mermaid
flowchart TB
  SW1(("SW1<br/>10.0.0.0/24"))
  R1["R1 · RID 1.1.1.1<br/>LAN 192.168.1.0/24"] ---|Gi0/0 .1| SW1
  R2["R2 · RID 2.2.2.2<br/>LAN 192.168.2.0/24"] ---|Gi0/0 .2| SW1
  R3["R3 · RID 3.3.3.3<br/>LAN 192.168.3.0/24"] ---|Gi0/0 .3| SW1
  R4["R4 · RID 4.4.4.4<br/>LAN 192.168.4.0/24"] ---|Gi0/0 .4| SW1
  R4 ---|"Gi0/2 203.0.113.2/30"| ISP(["ISP (stand-in)"])
```

Every router's Gi0/1 is its own LAN, and Loopback0 holds the address used as its router ID. Starting configs: [ospf-dr-bdr-start.txt](files/ospf-dr-bdr-start.txt).

## Steps

1. **Enable OSPF on R1–R3 first**, leaving R4 off for now. On each router (shown for R1):
    ```text
    router ospf 1
     router-id 1.1.1.1
     network 10.0.0.0 0.0.0.255 area 0
     network 192.168.1.0 0.0.0.255 area 0
     passive-interface gigabitethernet0/1
    ```

    *Why:* the router ID is set explicitly so the election is predictable. Otherwise it's the highest loopback IP, then the highest active interface IP. The LAN is **passive**: still advertised, but no hellos go to hosts that will never be OSPF neighbours.

2. **Read the election result.** `show ip ospf neighbor` on R1. With equal priorities, the highest RID among the routers taking part *at election time* wins. If you configured R1–R3 within about 40 seconds of each other, R3 should be DR and R2 BDR. If R1 sat alone through its 40-second wait timer, it elected *itself*, and it keeps the role. That's the same non-pre-emptive behaviour as the next step.

3. **Now bring R4 in** with the same configuration.

    *Why this step matters:* R4 has the highest RID, but it **doesn't** become DR. The election isn't pre-emptive: an existing DR/BDR keeps the role until it fails. R4 becomes a DROTHER.

4. **Force the roles you want:** R1 as DR, R2 as BDR, and R4 never involved.
    ```text
    R1(config-if)# ip ospf priority 255      ! on Gi0/0
    R2(config-if)# ip ospf priority 200
    R4(config-if)# ip ospf priority 0
    ```
    Then, on all four, `clear ip ospf process` and answer `yes` (`do clear ip ospf process` works from config mode).

    *Why:* priority is checked before RID. 0 means "never DR/BDR". Nothing changes until the adjacencies restart, because the election isn't pre-emptive.

5. **Share a default route from R4.**
    ```text
    R4(config)# ip route 0.0.0.0 0.0.0.0 203.0.113.1
    R4(config)# router ospf 1
    R4(config-router)# default-information originate
    ```

    *Why:* R4 has the internet exit, and `default-information originate` advertises its default route into OSPF as `O*E2` on the other routers.

## Verify

- [ ] `show ip ospf neighbor` on R1: R2 is `FULL/BDR` and R3 and R4 are `FULL/DROTHER`, since R1 as DR is fully adjacent with everyone.
- [ ] `show ip ospf neighbor` on R3: `FULL` with R1 (DR) and R2 (BDR), `2WAY/DROTHER` with R4. That is healthy.
- [ ] `show ip ospf interface gi0/0` on R4 shows `State DROTHER, Priority 0`.
- [ ] `show ip ospf interface brief` on any router lists Gi0/1 too (passive interfaces are still in OSPF) with 0 neighbours.
- [ ] `show ip protocols` on R1 shows the router ID, the networks and `Passive Interface(s): GigabitEthernet0/1`.
- [ ] `show ip route ospf` on R1 has routes to 192.168.2.0/24, 3.0 and 4.0 with `[110/2]`, plus `O*E2 0.0.0.0/0` via 10.0.0.4.
- [ ] PC (or ping source) on R1's LAN reaches R3's LAN: `ping 192.168.3.1 source gi0/1`.
- [ ] You can explain why R3 and R4 stop at 2-Way, and why that is correct.

## Break it, fix it

1. On R2 Gi0/0: `ip ospf hello-interval 5`.

    ??? success "What you should see, and the fix"
        R2 loses all its neighbours after the dead timer expires, and the others drop R2. `show ip ospf interface gi0/0` shows `Hello 5, Dead 20` vs `10/40` elsewhere. Hello and dead timers must match. Remove the command.

2. On R3, change its LAN statement to `network 192.168.3.0 0.0.0.255 area 1`, *and* its Gi0/0 statement to `area 1`.

    ??? success "What you should see, and the fix"
        R3 has no neighbours on the segment: an area mismatch. The log shows a "mismatched area ID" message. All routers on a link must agree on the area. Fix the area numbers.

3. On R1: `passive-interface gi0/0` (the shared segment, by mistake).

    ??? success "What you should see, and the fix"
        R1 drops every adjacency, since a passive interface sends no hellos. Its LAN route disappears from the other routers. Easy to miss because the config "looks" right. `show ip protocols` lists the passive interfaces.

4. On R2, set `router-id 1.1.1.1` and clear the process.

    ??? success "What you should see, and the fix"
        Duplicate router ID: the adjacency fails, or routes flap, and the log shows `%OSPF-4-DUP_RTRID_NBR`. RIDs must be unique. Restore 2.2.2.2 and clear the process.

5. On R4 Gi0/0: `ip mtu 1400`.

    ??? success "What you should see, and the fix"
        Neighbours see R4, but the adjacency sticks in **EXSTART/EXCHANGE** because the database descriptions carry a mismatched MTU. Hellos look fine, which is what makes this tricky. Fix the MTU. (`ip ospf mtu-ignore` is a workaround, not a fix.)

6. On R1, replace the LAN network statement with `network 192.168.1.0 0.0.0.0 area 0`.

    ??? success "What you should see, and the fix"
        The wildcard 0.0.0.0 matches only the address 192.168.1.0 itself, which isn't the interface IP (.1), so Gi0/1 drops out of OSPF and 192.168.1.0/24 vanishes from the other routers. Use `0.0.0.255`, or match the interface IP exactly: `network 192.168.1.1 0.0.0.0 area 0`.
