# Gate Pass Home: Problem and Solution

## Who it is for

Hostel students in Hyderabad who travel home by train for winter break.

## Why this season

In winter break a hostel empties in a few days. Students from the same hostel leave on the same evenings, often late at night, for the same few railway stations. This only happens in this season, and it happens to a lot of students at the same time, so the chance of finding someone going the same way is high.

## The problem

Many students take an auto alone and pay the full fare for a vehicle with three seats. Finding someone to share with means asking in group chats and agreeing a time and a meeting point by hand. Most students give up and go alone. That costs more and is less comfortable at night.

| Problem | Effect on the student |
|---|---|
| Students leave on the same nights for the same stations | Many empty seats in many autos |
| Sharing is arranged by hand in group chats | It takes time, so most students give up |
| Time and meeting point must be agreed one by one | Confusion and missed rides |
| Students go alone, often late at night | Higher fare and less comfort |

## Our solution

Gate Pass Home matches students who leave for the same station at about the same time, so **three of them share one auto and split the fare**.

| Problem | How Gate Pass Home solves it |
|---|---|
| Hard to find people going the same way | The student picks one of 12 Hyderabad stations, a date and a leaving time. The app lists groups leaving within 30 minutes |
| Nobody to share with | If no group matches, the student creates one, and others can join it |
| Two students taking the last seat | Joining is atomic, so the same seat cannot be taken twice |
| Agreeing time and meeting point by hand | The trip card shows the members, the pickup stops and a live countdown |
| Telling the driver where to go | One Google Maps route for the whole group and a ready WhatsApp message for the auto driver |
| Privacy of the pickup spot | The exact spot stays in the browser. Only an area about 1 km wide is saved on the server |
| Waiting without knowing | A waiting group refreshes every 8 seconds, so seats fill on screen |

## Result for the student

- Pay about one third of the auto fare.
- A safer, more comfortable trip at night, with two other students from the hostel.
- No group chats and no manual planning. From sign-up to a full auto with a route takes about a minute.

## Where AWS fits

AWS is the whole backend:

- **AWS Amplify Hosting:** serves the app.
- **Amazon API Gateway (HTTP API):** receives every request on 3 routes.
- **AWS Lambda (Python):** validates input, finds groups, creates groups and joins them.
- **Amazon DynamoDB:** stores the ride groups. Each group expires automatically through a TTL.
- **AWS IAM, CloudWatch Logs and AWS SAM:** access control, logs and one-command backend setup.

## How it can grow

- Add more cities and more stations.
- Add bus stations and airports.
- Add a safety check, such as sharing the trip with a friend.

*Note: the list above is a suggestion for the future. It is not built yet, so do not show it in the demo video as a working feature.*