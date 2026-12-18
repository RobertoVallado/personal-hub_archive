---
title: Show-output drills
description: Read real-looking IOS output and answer what it means.
---

# Show-output drills

The exam shows you output and asks what's going on far more often than it asks you to recall a fact. These drills use hand-written outputs for each command, plus routing tables and interface summaries that are generated fresh every time. Any question you miss is added to your [flashcards](flashcards.md) with the output attached.

<div class="cp-drills" data-set="show"></div>

## Reading order that works

- **`show ip route`**: codes → prefix/length → `[AD/metric]` → next hop / exit interface. Pick the **longest prefix** first. AD only breaks ties for the *same* prefix.
- **`show ip ospf neighbor`**: State is `FULL` or `2WAY`, followed by the neighbour's role. 2WAY between two DROTHERs is healthy. EXSTART/EXCHANGE that never finishes suggests an MTU mismatch.
- **`show vlan brief`**: trunk ports don't appear. A port listed under two VLANs is an access port with a voice VLAN.
- **`show interfaces trunk`**: read all four blocks. A VLAN can be allowed but still blocked by STP or pruned.
- **`show ip interface brief`**: administratively down = `shutdown`. down/down = Layer 1. up/down = Layer 2 (encapsulation, keepalives).
