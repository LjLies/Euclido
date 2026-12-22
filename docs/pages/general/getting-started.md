---
title: Getting Started
category: General
order: 8
---

# Getting Started

This page explains how to get from a supported robot to a working Euclido installation.

<!-- toc -->

## Choosing a robot

You need a robot from the [supported robots](/pages/general/supported-robots/) list. Other models don't work.

## Rooting the robot and installing Valetudo

Euclido has no installation images of its own. The rooting guides install Valetudo first, and you then [switch to Euclido](#switching-to-euclido).

After you've acquired your supported vacuum robot, the next step is to do a simple test run **before** you void
your warranty. Usually it's possible to simply use the buttons on the robot to start a cleanup. No need to use an official app.

Since it is your robot, you will have to decide if everything looks fine to you.
However, for your convenience, here are some common things to ask/check:

- Does it die right away? 
- Does it pick up dirt?
- Does it navigate somewhat properly?
- Does it dock and charge successfully on its own?
- Does it auto-empty? (if applicable)
- Does it clean the mops? (if applicable)

If everything seems to be working fine with no unexpected error messages, weird behaviour or things catching fire, you can
now start following the rooting instructions for your [supported robot](/pages/general/supported-robots/).

## Joining Wifi

With your robot rooted and Valetudo installed, the next step is to join your robot to your Wi-Fi network
so that you can interact with it.

Simply connect to the Wi-Fi AP of your now rooted robot and open its IP in your browser:

[<img src="https://user-images.githubusercontent.com/974410/198879902-4d1de531-1537-4e89-b85c-17c693ed8fdc.png" height=600>](https://user-images.githubusercontent.com/974410/198879902-4d1de531-1537-4e89-b85c-17c693ed8fdc.png)

The IP may vary based on your model of robot. Usually, it's either `http://192.168.5.1`, `http://192.168.8.1` or `http://10.201.126.1/`.
Note that some browsers might try redirecting you to `https://` without you noticing.

If the robot does not provide a Wi-Fi AP, you will need to spawn it first.
For most Xiaomi-ecosystem-style robots, this means pressing and holding the two outer buttons
(usually "Home" and "Spot Clean" or "Home" and "Power" if there are just two) until the robot talks to you.

Some supported robots may have dedicated connectivity buttons you need to press and hold.
If it is anything more special than that, you will find guidance for your model of robot on the
[Supported Robots](/pages/general/supported-robots/) docs page.

The robot may also have come with a manual by the vendor, which might contain guidance.

On recent versions of Android, don't forget to disable mobile data and click through about seven nagscreens as otherwise the OS will not route
any traffic to the Wi-Fi AP as it doesn't provide any internet connectivity.

## Switching to Euclido

Once Valetudo works, replace its program file on the robot with Euclido's:

1. Look up the `Valetudo Binary` of your robot on the [supported robots](/pages/general/supported-robots/) page.
   Euclido's files have the same names, for example `valetudo-aarch64`.
2. Download the matching file from [Euclido's releases](https://github.com/LjLies/Euclido/releases).
3. Connect to the robot with SSH and find where Valetudo is installed. The usual places are:
   - Dreame: `/data/valetudo`
   - Roborock: `/usr/local/bin/valetudo` if it came with the firmware image, as on the S5, or `/mnt/data/valetudo`
     if it was copied to the robot separately, as in the FEL guide
   - Midea: `/userdata/valetudo`

   If it isn't there, `ps | grep valetudo` shows the path of the running program.
4. Make a backup copy of that file on your computer, then stop Valetudo with `killall valetudo`.
5. Put Euclido's file in its place, with the same name (`valetudo`), and run `chmod +x` on it.
6. Run `reboot`.

Your settings are kept. After this, Euclido's own updater installs new versions.

## Using Euclido

With your robot connected to your home network, you can now start using it by simply opening
its webinterface in the browser of your choice unless your choice is the Internet Explorer.

If you don't know how to find said Webinterface, you can use the [android companion app](/pages/companion_apps/valetudo_companion/),
which will autodiscover Euclido instances on your network.

[<img src="https://github.com/Hypfer/valetudo-companion/raw/master/fastlane/metadata/android/en-US/images/phoneScreenshots/screenshot-02.png" width=250>](https://github.com/Hypfer/valetudo-companion/raw/master/fastlane/metadata/android/en-US/images/phoneScreenshots/screenshot-02.png)

If you're using a computer running Microsoft Windows, you can also open the explorer and navigate to "Network" where your new robot should also be autodiscovered.

<img src="https://user-images.githubusercontent.com/974410/127387044-da7e8c18-390f-40bc-88b1-3ff316e4e6cf.png" alt="image">

## Now What?

Congratulations! You have now significantly increased the baseline cleanliness of your living space.

It is strongly recommended to now connect Euclido to the home automation system of your choice such as [Home Assistant](/pages/integrations/home-assistant-integration/).

Using that, you can now do things such as

- running a cleanup after everyone has left the building
- clean a room by double-pressing its light switch

and more.

Also, consider checking out the companion apps section of the docs where you can find stuff like [Valeronoi](https://github.com/ccoors/Valeronoi),
which can build a Wi-Fi signal heatmap from the data provided by Euclido.

Or maybe you're interested in [importing your floor plan into minecraft or the source game engine](/pages/companion_apps/fun_games/)?
