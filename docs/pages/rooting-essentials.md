---
title: Rooting Essentials
category: Misc
order: 15
---
# Rooting Essentials

This page contains a general overview of vacuum robot rooting.

To find the correct rooting instructions for your specific model of robot, check out the [supported robot](/pages/general/supported-robots/) page.

## Requirements

### Skills

Rooting is an advanced topic, and a mistake can **permanently brick the robot**.

Thus, to safely root your robot and install Valetudo, you will need prior knowledge in:
- GNU+Linux-based operating systems
- usage of a text-based shell (the Terminal)
- an understanding of how networks work, what an IP address is, what a webserver is, etc.
- and more.

If you don't know these, ask someone with experience for help. The guides don't cover the basics.

### Software

The rooting instructions were written and tested with **Debian** on an **x86** computer. Booting it from a live USB drive is usually enough.
Other Linux distributions can work too, but the guides aren't tested with them.

## General high-level notes on rooting

While the exact procedures vary greatly based on the device in question, the general ideas behind the different rooting methods is always the same.

Please note that this overview is greatly oversimplified and mostly describes what you - the user - does during rooting.
There's much more to the whole process of rooting a previously unknown vacuum robot.
Figuring out each of these (and more!) steps does take a very long time and tons of work.

### 1. Gain write access to the system storage

First, we need some way of writing to the system storage.
Most of the time this means getting a root shell on the vendor firmware either through exploits or backdoors or similar.
Sometimes, there can also be a SoC bootrom that allow such kind of write access independent of the OS.

As a last resort, it's also sometimes possible to desolder the storage chip entirely and program it outside of the system.
That is of course very advanced and something that most people can't do.

During research for a new root, the challenging parts here are usually stuff such as encryption, signed filesystems,
signed executables, finding vulnerabilities/exploits, getting them to work reliably and easy to use etc.

### 2. Achieve persistence

Once we have a way to write to the system storage, we can leverage that to open up easier ways of getting to that point.

This usually means setting up something that exploits a vulnerability on startup, changing the root password to something known,
spawning a (password-less) shell on some UART or deploying an SSHd or a very retro telnetd with a known or no password.

During research for a new root, the challenging parts here are usually the same as above. Encryption, signed filesystems,
signed executables but also stuff such as firewalls, missing libraries and more

### 3. Do the thing

Now that we have full and easy access to the system, we can finally do what we came for.

This means deploying Valetudo, figuring some way of running it on system start, modifying the vendor software so that it stops talking to the cloud and more

During research for a new root, the challenging part here is understanding the whole business logic of the robots operating system
and of course getting it to work without the cloud.
Sometimes, previous knowledge from other robots can be reused while in other situations you'll start reverse engineering from scratch.
