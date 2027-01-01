# Euclido

Euclido is a fork of [Valetudo](https://github.com/Hypfer/Valetudo), the cloud replacement for vacuum robots,
with "quality of life" additions mainly targeted at Eureka (Midea) robots such as the J15 series:
personalized room settings and room order, curtains and thresholds, more obstacle types and other conveniences.

It is not made or supported by the Valetudo project, so please don't report problems with Euclido there.
Euclido couldn't exist without Valetudo, nor without [Dennis Giese](https://dontvacuum.me/), who makes rooting these robots possible.

## What Euclido adds

For Eureka (Midea) J15 robots:
- **Respecting segment cleaning order**: these robot would normally ignore the order you clicked rooms to clean, but now they will heed it.
- **Personalized mode and room settings**: passes, mode, fan speed, water usage and route for each room,
  plus a cleaning order that applies to every full cleanup (see Room Settings in the menu).
- **Smart mode** without the vendor cloud: it uses the same room settings, always mops, and picks what it considers to be the "best" room order.
  With the **Mop Wash After Every Room** quirk, the robot washes its mop pads after each room, and for now this is the only really meaningful difference compared to Personalized mode (but I plan to make it into more of a real cloudless "smart mode", by having floor type etc influence its behavior).
- **Curtains and thresholds** as map annotations, so the robot knows where it can pass, and a **Curtain Recognition** switch next to the existing Threshold Recognition one (the effects on the J15 Pro Ultra is still unclear, and it will probably only go under some curtains and not others based on my experience).
- **Obstacle names** for all the object types the robot can report, and **obstacle sounds**: an MP3 of your choice
  played when a new obstacle is detected, silenced in DND mode (see `docs/pages/usage/obstacle-sounds.md`).
- **Recognized furniture and doors** (beds, sofas, tables, doors) can either be shown as obstacles or just logged (in the Euclido options). A quirk turns their recognition on and off, but I recommend keeping it on as they may be used for Smart mode in the future.
- Separate **Avoid** and **Cross** carpet modes, where "Avoid" can make use of "Increased carpet avoidance" (based on AI with the RGB camera rather than just the carpet sensor).
- A manual trigger for the **dock self-cleaning**
- **Mop washing every 7 or 12 m²**, besides the usual 5, 10, 15, 20 and 25 (Mop Cleaning Frequency), where 12 m² matches what the OEM app offers.
- **Automatic detection of floor materials** that won't interfere with manual setting of them.
- A **Continuous Clean** quirk: this is available in the OEM app but couldn't be toggled here previously, and it lets you choose between resuming cleaning at a computed battery percentage that will let the robot finish the job (with a minimum threshold of 30%, or at 60% regardless of job specifics.
- **Water usage in liters**, per job and in total, estimated from the flow rate that the dock of the J15 measures
  (Statistics, MQTT and Home Assistant), and **water filter countdown**: enter how many liters the limescale filter you use for the dock's water lasts, and Consumables will show what's left of it (Euclido options, off by default, J15 Pro Ultra).
 - **Emergency light**: the robot's camera light turns on when its dock loses power (Euclido options, off by default).
 
Fixes:
- **Live path and robot position** on the J15 Pro Ultra, updated about every 2 seconds instead of every 92.
- **Collision-avoidant navigation** switch flipped, it did the opposite of what one would think.
- **Start resumes an interrupted job** where possible, for example after a long pause or an error, instead of beginning a new one.
- Camera streaming at a more manageable 24 fps instead of 30 fps, although you may still have mixed luck with it on this robot's board.
- A fix for the map editor, where dragging one line or zone over another could annoyingly have the latter "hijack" the motion.

For all robots:
- A **geometric web interface** after the Euclido logo: thin lines, flat ink-on-paper surfaces in light and dark mode, sentence case, and Statistics badges drawn as medallions that gain a side with every achievement tier.
- **Map rotation** in steps of 90°, saved per robot (Map Options → Maps).
- **Keyboard shortcuts** on the map: Delete removes the selected zone, wall or area, Escape deselects it, Tab steps
  through them and the arrow keys move them. The restriction and annotation editors also get **Undo** (button or Ctrl+Z).
- Small **specks of floor and wall outside the rooms** (lidar seeing through windows or reflections) are hidden
  from the map, so they no longer shrink its default zoom.
- On phones, the collapsed controls show the robot's state, mode, fan speed and water usage.
- The theme follows the system's light or dark setting.
- Updates from Euclido's own releases, or from its nightly builds.

## How it works

Euclido replaces the vendor's cloud and runs on the robot itself. It is not a custom firmware.<br/>
This diagram, from the Valetudo project, shows the principle:

[<img src="docs/pages/general/img/operation_principle.png" height=450>](docs/pages/general/img/operation_principle.png)

The robot keeps its vendor firmware, but needs no cloud connection, account or app, and its data stays in your network.

Euclido provides:
- a web interface for phones, tablets and computers;
- a REST API, with Swagger UI as its documentation;
- MQTT, for Home Assistant and other smart home systems.

It uses the same interface for robots of all vendors, so it doesn't cover every feature of the vendor apps.

See the [getting started guide](docs/pages/general/getting-started.md) and the [supported robots](docs/pages/general/supported-robots.md).
