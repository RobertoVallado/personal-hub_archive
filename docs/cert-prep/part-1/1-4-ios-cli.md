---
title: "1.4 Working in the IOS CLI"
description: Command modes, getting help, running vs startup config, passwords and saving, the skills every lab depends on.
---

# 1.4 Working in the IOS CLI

<div class="cp-meta"><span class="cp-tag cp-tag--v2">v2.0 · background for every lab</span><span class="cp-tag">Part 1</span></div>

!!! tip "Watch first: Jeremy's IT Lab"
    - [Day 4: Intro to the CLI](https://www.youtube.com/watch?v=IYbtai7Nu2g)
    - [Day 4 Lab: Basic Device Security](https://www.youtube.com/watch?v=SDocmq1c05s)

Every configuration question and every lab assumes you can move around the command line quickly. This chapter covers the modes, the shortcuts, where the configuration lives and the first security settings on a new device.

## Getting in

A new device is configured through its **console port**, with a rollover (or USB) cable and a terminal program. The usual settings are 9600 baud, 8 data bits, no parity, 1 stop bit and no flow control ("9600 8N1"). Remote access over the network, Telnet or better SSH, comes later (Part 4) and needs an IP address first.

## Command modes

| Mode | Prompt | How you get there | What you do there |
|---|---|---|---|
| User EXEC | `R1>` | Log in | Limited `show` and `ping` |
| Privileged EXEC | `R1#` | `enable` | All `show` and `debug` commands, save, reload |
| Global configuration | `R1(config)#` | `configure terminal` | Settings for the whole device |
| Interface configuration | `R1(config-if)#` | `interface g0/0` | Settings for one interface |
| Line configuration | `R1(config-line)#` | `line console 0` / `line vty 0 15` | Console and remote access settings |

- `exit` goes up one level. `end` or **Ctrl+Z** returns straight to privileged EXEC.
- Configuration commands take effect **immediately**. There is no "apply" button.
- `show` commands don't run in configuration mode unless you prefix them with **`do`**: `R1(config-if)# do show ip interface brief`.

## Getting help and saving keystrokes

- **`?`** lists the commands available in the current mode. `sh?` lists commands starting with *sh*; `show ?` lists what can follow `show`.
- **Tab** completes a partly typed keyword.
- **Abbreviations** work as long as they are unambiguous: `conf t`, `sh ip int br`, `int g0/1`, `no shut`. `ip ro` fails because both `route` and `routing` match.
- The **up arrow** (or Ctrl+P) recalls previous commands.
- The **`no`** form of a command removes or reverses it: `no shutdown`, `no ip address`, `no description`.
- Error markers: `% Invalid input detected at '^' marker` points at the bad word; `% Incomplete command` means something is missing; `% Ambiguous command` means the abbreviation is too short.

## Running vs startup configuration

| | running-config | startup-config |
|---|---|---|
| Lives in | RAM | NVRAM |
| What it is | The configuration in effect *now* | The configuration loaded at the *next boot* |
| Survives a reload? | No | Yes |

Your changes only go into the running-config. To keep them, save in privileged EXEC with any of:

```text
R1# copy running-config startup-config
R1# write memory
R1# write
```

`show running-config` and `show startup-config` display each one. To throw away unsaved changes, reload without saving. To start from scratch, `write erase` (or `erase startup-config`) and then `reload`.

## First settings on a new device

```text
Router> enable
Router# configure terminal
Router(config)# hostname R1
R1(config)# enable secret Str0ngPass
R1(config)# line console 0
R1(config-line)# password C0nsolePass
R1(config-line)# login
R1(config-line)# exit
R1(config)# service password-encryption
R1(config)# end
R1# write memory
```

### `enable password` vs `enable secret`

Both protect privileged EXEC, but they store the password differently:

| | `enable password` | `enable secret` |
|---|---|---|
| Stored as | Plain text (or type 7 with `service password-encryption`) | A hash (type 5 MD5, or type 8/9 on newer IOS) |
| If both are set | Ignored | **Wins** |

**Always use `enable secret`.**

### `service password-encryption`

This obscures the plain-text passwords (console, VTY and `enable password`) in the configuration as **type 7**, so they can't be read over your shoulder. Type 7 is easily reversed, so it is not real protection. `enable secret` is unaffected because it is already hashed.

### Line passwords need `login`

On the console line, `password` sets the password but **`login`** is what makes the device ask for it. Without `login`, the password is never checked. Later (Part 4), `login local` checks a username and password from the local user database instead.

## Reading the running-config quickly

Long configs are easier to read with output filters:

```text
R1# show running-config | include hostname
R1# show running-config | section line
R1# show running-config interface g0/0
```

`| include` shows matching lines, `| section` shows a matching section with its indented lines, and `| begin` starts from the first match.

## Summary

| Topic | Remember |
|---|---|
| Modes | `>` user, `#` privileged, `(config)#` global, `(config-if)#` interface, `(config-line)#` line |
| Move around | `enable`, `configure terminal`, `exit` up one, `end`/Ctrl+Z to `#` |
| `do` | Run EXEC commands from configuration mode |
| running vs startup | RAM, live, lost on reload / NVRAM, loaded at boot |
| Save | `copy running-config startup-config` = `write memory` |
| enable secret | Hashed; beats `enable password` |
| password-encryption | Type 7, weak; only hides plain-text passwords |
| Console password | `password` **and** `login` |

<div class="cp-quiz" data-quiz="1.4"></div>

<div class="cp-chapter-end" data-chapter="1.4"></div>
