<!-- 2026.12.1 -->
First full release of Euclido, a fork of [Valetudo](https://github.com/Hypfer/Valetudo) with quality-of-life features, mainly for Eureka (Midea) J15 robots. It includes the changes from Valetudo 2026.12.0.

The [README](https://github.com/LjLies/Euclido/blob/2026.12.1/README.md) lists everything Euclido adds.

## Installing

Follow [Switching to Euclido](https://github.com/LjLies/Euclido/blob/2026.12.1/docs/pages/general/getting-started.md#switching-to-euclido), also if you have the pre-release. Your settings are kept, and later updates can be installed from the web interface.

## Changes since the pre-release

**All robots**
- New look for the web interface, in light and dark mode, with redrawn Statistics badges.
- The map works again in Home Assistant with the MQTT Vacuum Camera integration.
- Lower memory use with MQTT.
- The installed web app works when password protection is on.

**Eureka (Midea) J15**
- Smart mode works without the vendor cloud, using your own room settings. A new quirk washes the mop pads after every room.
- Recognized furniture and doors no longer show up as obstacles. You can turn them back on in the Euclido options.
- A new Continuous Clean quirk lets the robot resume a job as soon as it has enough charge for the rest of it.
- Obstacle sounds stay silent during Do Not Disturb.
- On the J15 Pro Ultra, Statistics and Home Assistant show an estimate of the water used, in liters. Consumables can also count down a water filter, if you use one.
- Start resumes an interrupted job where possible, for example after a long pause or an error, instead of beginning a new one.
- In the personalized mode, each room keeps its own number of passes.
- Room settings no longer get switched off permanently by mistake.
- The same kind of obstacle is announced at most once a minute.

**Dreame and Mova**
- Support for more V50 and Z60 models, with more of their options.
- Fixed saving map annotations on newer firmware.
- More error messages are recognized.
