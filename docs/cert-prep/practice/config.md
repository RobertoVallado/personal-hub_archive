---
title: Config exercises
description: Type the IOS commands for a task; abbreviations are accepted.
---

# Config exercises

Type the configuration as you would on the CLI, one command per line. Common abbreviations work: `int g0/1`, `sw mo acc`, `sw acc vl 10`, `no shut`, `net 10.0.0.0 0.0.0.255 ar 0`. Where the real CLI would call an abbreviation ambiguous (`ip ro` could be `route` or `routing`), so does the checker. Prompts like `SW1(config)#`, plus `conf t`, `exit`, `end` and `do …` lines, are ignored, so you can paste from Packet Tracer.

<div class="cp-drills" data-set="config"></div>

!!! note "How the checker works"
    Keywords can be shortened as long as the abbreviation is unambiguous (`int`, `sw`, `mo`, `acc`, `tr`, `nat`). Values must be exact: VLAN numbers, IP addresses, masks, names. Interface names can be written any common way: `g0/1`, `gi 0/1`, `GigabitEthernet0/1`. The checker is stricter than the exam's simulator about extra commands. A line marked "not expected here" is usually a typo, a wrong mode or a command that doesn't belong in the task.
