---
title: Firmware Updates
category: Usage
order: 13
---

# Firmware Updates

A rooted robot will no longer do OTA firmware updates through the vendor's cloud infrastructure.
That means that whatever rooted firmware you install during rooting will always be exactly that one.

New firmwares have usually been improvements, so it can be worth updating from time to time.
The latest supported version is the one on <a href="https://builder.dontvacuum.me" rel="noopener" target="_blank">the dustbuilder</a>. It may be older than the latest version in the vendor app.

## How to update

Updating is pretty straightforward though and just more of the same.
Since rooting means installing a full rooted firmware image, updating the firmware just means installing another full rooted firmware image (but based on a newer firmware).

It is not required to go through the whole initial rooting procedure again, as a rooted firmware grants you root on the machine.
All you thus need is shell access via SSH or UART/ADB (depending on the bot).

Using that access, you build a new firmware using the "for manual installation using SSH" option of <a href="https://builder.dontvacuum.me" rel="noopener" target="_blank">the dustbuilder</a>, download it to the right location on the robot, then do the right thing to install it.

Said right location and right thing can usually be deduced from the initial rooting instructions, and will probably be something like "run the bundled install script".

If not, a `/tmp` with sufficient free space for tar + unpacked contents is probably a good guess for the former - as it is usually a `tmpfs`. If that does not exist, a large writable partition - usually `/data`, `/mnt/data` or `/userdata` - is the next best option - and will require a cleanup once you're done.

The right script to run will likely be the least specifically named bundled one with a name along the lines of `install.sh` - unless there is exceptionally strong reason to believe otherwise.


Flashing a new image can brick the robot, just like the initial rooting, so read the instructions for your robot carefully.

### Misc notes

Don't forget that the robot needs to be docked and charging during the install.

If your robot has multiple system partitions in an A/B configuration like most of them do, you can run that install procedure twice for good measure.
It is however not required to do that.
