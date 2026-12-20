# Gate Pass Home: Project Overview

Gate Pass Home matches hostel students who leave for the same Hyderabad railway station at about the same time, so three of them share one auto and split the fare. It is an installable web app that runs on a laptop and a phone, and every part of its backend runs on AWS.

| Item | Detail |
|---|---|
| Event | Winter Hacks 2026 (WeMakeDevs and AWS) |
| Team | Frostforge, 2 members |
| Built for | Hostel students travelling home by train for winter break |
| Live app | [frostforge-winterhacks-2026.amplify.app](https://frostforge-winterhacks-2026.amplify.app) |
| Repository | [github.com/Shaikmajidali/frostforge-winterhacks-2026](https://github.com/Shaikmajidali/frostforge-winterhacks-2026) |
| Demo video | See [https://youtu.be/OBxEYTehTu8?si=WrGwYb_oismJBtfD] or(YouTube.md) |

## The problem

In winter break a hostel empties in a few days. Students from the same hostel leave on the same evenings, often late at night, for the same few railway stations. Many of them take an auto alone and pay the full fare for a vehicle with three seats. Finding someone to share with means asking in group chats and agreeing a time and a meeting point by hand, so most students give up and go alone. That costs more and is less comfortable at night.

## What we built

A student signs up, picks one of 12 Hyderabad stations, a date and a leaving time, and can add a pickup location. The app lists groups leaving within 30 minutes, or lets the student create one. When three students have joined, the group is full and a trip card opens with:

- the members and the pickup stops
- a live countdown
- one Google Maps route for the whole group
- a ready WhatsApp message for the auto driver

The design follows the festive season, with snow, aurora and Santa scenes drawn in HTML, CSS and SVG.

## How it works

1. **Sign up or sign in** with a first name, email and password. Accounts are saved in the browser only.
2. **Describe the trip:** pick a station from 12 Hyderabad stations, a date from today to 25 days ahead, a leaving time, and a pickup point (the current location or the hostel main gate).
3. **See matching groups.** The app lists groups for the same station and date leaving within 30 minutes. If nobody matches, a No match screen offers Create new group or Change my trip.
4. **Join a group.** Each group has three seats. Joining is atomic, so two students cannot take the same last seat.
5. **Open the trip card** when the group is full: members, pickup stops, a live "Leaves in" countdown, one Google Maps route for the whole group, and a ready WhatsApp message for the auto driver.

## Features that matter to students

- **Privacy:** the exact pickup spot stays in the browser. Only an area about 1 km wide is saved on the server.
- **Installable:** a web app manifest and a service worker let a student install it on a phone or laptop. An offline page shows when there is no network.
- **Live updates:** a waiting group refreshes every 8 seconds, so a student sees seats fill without reloading.
- **Server-side validation:** the Lambda checks the station, date, time, name and pickup location on every request.

## The app on a laptop

| Step | Screenshot |
|---|---|
| 1. Sign up with a first name, email and password | ![Sign up](images/image2.png) |
| 2. Sign in. The three points on the left explain the app in one glance | ![Sign in](images/image3.png) |
| 3. Find your ride: station, date, leaving time, and a pickup preview with the nearest station | ![Find your ride](images/image4.png) |
| 4. No match: the student can create a group or change the trip | ![No match](images/image5.png) |
| 5. Matching groups: a group leaving at 15:00 for Nampally with 1 of 3 seats filled | ![Matching groups](images/image6.png) |
| 6. After joining: 2 of 3 seats filled, waiting for one more student | ![Joined](images/image7.png) |
| 7. Full group: members, pickup stops, live countdown, Google Maps route and the Send trip to the auto driver button | ![Trip card](images/image8.png) |

## The same app on a phone

The app fits a phone screen with large buttons and no sideways scrolling. These screens come from an Android phone signed in as a second student, Mosin, so they show the same group from two devices. Left to right: find a ride, joined with 2 of 3 seats filled, the full group with its route, and the trip card with the countdown and buttons.

![Phone screens](images/image9.png)

## Links

- Live app: [frostforge-winterhacks-2026.amplify.app](https://frostforge-winterhacks-2026.amplify.app)
- Repository: [Shaikmajidali/frostforge-winterhacks-2026](https://github.com/Shaikmajidali/frostforge-winterhacks-2026)

- youtube: [https://youtu.be/OBxEYTehTu8?si=WrGwYb_oismJBtfD]