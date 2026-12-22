---
title: FAQ
category: Misc
order: 5
---
# Frequently asked questions

<!-- toc -->

## Can I use Euclido without an internet connection?

Yes. Only two parts of Euclido connect to the internet:

1. The NTP client. You can disable it or point it to a server on your network.
2. The updater. It only contacts GitHub when you click on "Check for Updates".

Some robot firmwares also check their connectivity:

1. They ping the default gateway, for example your router. This is required, and blocking it causes problems.
2. They ping the internet, for example `8.8.8.8`. You can block this.

Firmware features such as obstacle avoidance with image recognition run on the robot and keep working offline.

## Can I run Euclido on another device and redirect the robot's cloud DNS to it?

No. It has to run on the rooted robot itself.

## Can I use it on a robot that isn't on the list?

No. Each robot needs a way to root it and code written for its firmware.
The [supported robots](/pages/general/supported-robots/) page has the full list.

## Is there HTTPS support?

No, the web interface uses HTTP. If you need HTTPS, put a reverse proxy with a certificate in front of it.

## Do I need an app?

No. The web interface works in any recent browser on phones, tablets and computers. Bookmark the robot's IP address or its mDNS hostname.
On Android, the optional [companion app](/pages/companion_apps/valetudo_companion/) finds robots on your network.

## Is Matter supported?

No. Smart home systems can connect through [MQTT](/pages/integrations/mqtt/) or the REST API.
