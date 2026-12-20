# Gate Pass Home

**Share an auto to the railway station. Go home together this winter.**

Gate Pass Home matches hostel students who are leaving for the same railway station at the same time, fills an auto with three riders, and gives the group one route to send to the driver. It is a serverless application on **AWS Amplify, API Gateway, Lambda and DynamoDB**, built for **Winter Hacks 2026** (theme: winter and the festive season).

| | |
|---|---|
| **Live app** | https://frostforge-winterhacks-2026.amplify.app/ |
| **Demo video (under 3 minutes)** |[ https://youtu.be/YOUR-VIDEO-ID](https://youtu.be/OBxEYTehTu8?si=jNGXdyFDkH_nJmhh) |
| **Source code** | https://github.com/Shaikmajidali/frostforge-winterhacks-2026 |
| **Built by** | Shaik Majid Ali|

## Contents

1. [The problem](#the-problem)
2. [The solution](#the-solution)
3. [Features](#features)
4. [Architecture](#architecture)
5. [Where AWS fits](#where-aws-fits)
6. [API reference](#api-reference)
7. [Data model](#data-model)
8. [Repository structure](#repository-structure)
9. [Getting started](#getting-started)
10. [Configuration](#configuration)
11. [Testing](#testing)
12. [Privacy and security](#privacy-and-security)
13. [Design decisions](#design-decisions)
14. [Roadmap](#roadmap)
15. [Judging criteria](#judging-criteria)
16. [AI tools used](#ai-tools-used)
17. [Credits and licences](#credits-and-licences)

## The problem

Winter break empties a hostel in a few days. Students from the same hostel leave on the same evenings, often late at night, for the same few railway stations. Many take an auto alone and pay the whole fare for a vehicle with three seats.

Finding someone to share with today means asking in group chats, waiting for replies, and agreeing a time and a meeting point by hand. Most students give up and go alone, which costs more and is less comfortable at night.

## The solution

A booking that takes about a minute:

1. **Sign up or sign in.**
2. **Say where and when.** Choose one of 12 Hyderabad stations, a date (today up to 25 days ahead) and a leaving time. Optionally add your location as the pickup point.
3. **Join a matching group** that leaves within 30 minutes of your time, or **create a new one**.
4. **Get the trip card** once all three seats are filled: members, pickup areas, a live countdown, a map, one Google Maps route for the whole group and a ready-made WhatsApp message for the auto driver.

## Features

| Feature | Detail |
|---|---|
| **Smart matching** | Same station and date, leaving within 30 minutes of the requested time, sorted by time |
| **Three seats per auto** | The fare is split three ways. A group is full at 3 of 3 |
| **No double booking** | Joining is one conditional DynamoDB update. If two students tap the last seat together, one wins and the other sees "Group full" |
| **Privacy by design** | The server stores only an area about 1 km wide, never the exact pickup spot, and rejects points outside Hyderabad |
| **Nearest station** | Suggested from the rider's location with the haversine distance |
| **Live group** | The member list refreshes every 8 seconds and pauses in a background tab |
| **Trip card** | Map, stops, countdown, a multi-stop Google Maps route and a WhatsApp message for the driver |
| **Installable app** | Progressive Web App with a service worker, an Install app button and an offline page |
| **Responsive and accessible** | Pages fill the screen on laptops and phones. Skip link, labelled fields, live status messages and reduced-motion support |
| **Winter theme** | Aurora background, falling snow and an animated Santa scene |

## Architecture

![Gate Pass Home architecture on AWS](docs/architecture.png)

A student opens the app from **Amplify Hosting** (1). The UI sends a request to **API Gateway** (2), which invokes one **Lambda** function (3). The Python code validates the input and reads or updates **DynamoDB** (4, 5). The JSON reply travels back to the UI (6), which shows the group and opens the trip card when it is full (7).

What happens when a student joins a group:

```mermaid
sequenceDiagram
    autonumber
    actor S as Student
    participant UI as Gate Pass Home (PWA)
    participant AG as API Gateway
    participant L as Lambda (lambda_function.py)
    participant DB as DynamoDB (winterhacks-groups)

    S->>UI: Choose station, date, time and tap Find groups
    UI->>AG: GET /groups?station=&date=&time=
    AG->>L: Invoke
    L->>DB: Scan by station and date
    DB-->>L: Matching groups
    L-->>UI: Groups within 30 minutes
    S->>UI: Tap Join
    UI->>AG: POST /groups/{id}/join
    AG->>L: Invoke
    L->>L: Validate name and pickup area
    L->>DB: UpdateItem if group exists AND seats below 3 AND name is new
    alt Seat is free
        DB-->>L: Updated group
        L-->>UI: 200 group
        UI-->>S: You joined, live member list
    else Seat already taken
        DB-->>L: ConditionalCheckFailed
        L-->>UI: 409 Group full
        UI-->>S: Group full
    end
    Note over UI: At 3 of 3 seats the trip card opens with a countdown, Google Maps route and WhatsApp message
```

## Where AWS fits

| AWS service | Role in Gate Pass Home |
|---|---|
| **AWS Amplify Hosting** | Hosts the frontend over HTTPS and deploys from this repository using `amplify.yml`. The `frontend` folder is published as it is, there is no build step |
| **Amazon API Gateway (HTTP API)** | Public front door with three routes and CORS (`GET`, `POST`, `OPTIONS`, `content-type` header) |
| **AWS Lambda (Python 3.12)** | One function holds the logic: validation, matching, creating groups and joining. 256 MB memory, 10 second timeout |
| **Amazon DynamoDB** | Table `winterhacks-groups`, on-demand capacity, partition key `id`. The `ttl` attribute deletes a group a day after it leaves |
| **AWS IAM** | The Lambda role is limited to the one table (`DynamoDBCrudPolicy`) |
| **Amazon CloudWatch Logs** | Collects Lambda logs and errors |
| **AWS SAM (CloudFormation)** | `backend/template.yaml` creates the API, function, table and role in one command |

The backend runs in `us-east-1`. It is fully serverless, so there is no idle cost and nothing to patch.

## API reference

Base URL: the `ApiUrl` output of the SAM stack (no trailing slash).

| Method | Path | Description | Responses |
|---|---|---|---|
| `GET` | `/groups?station=&date=&time=` | Groups for that station and date leaving within 30 minutes of `time` | `200` list, `400` invalid details |
| `POST` | `/groups` | Create a group. The creator takes the first seat | `201` group, `400` invalid details |
| `POST` | `/groups/{id}/join` | Take one seat | `200` group, `404` not found, `409` name already in the group or `Group full` |

Every request is validated on the server: the station must be on the allowed list, the date cannot be in the past or more than 25 days ahead, the name must be 1 to 20 characters, and a pickup must be inside the Hyderabad area.

```bash
API="https://<your-api-id>.execute-api.us-east-1.amazonaws.com"
DAY=$(date -d "+3 days" +%F)        # any date from today up to 25 days ahead

# Create a group
curl -X POST "$API/groups" -H "content-type: application/json" \
  -d "{\"name\":\"Asha\",\"station\":\"Secunderabad\",\"date\":\"$DAY\",\"time\":\"18:30\",\"pickup\":\"17.43,78.50\"}"

# Find groups, then join one
curl "$API/groups?station=Secunderabad&date=$DAY&time=18:30"
curl -X POST "$API/groups/<group-id>/join" -H "content-type: application/json" -d '{"name":"Ravi"}'
```

Example reply from `POST /groups`:

```json
{
  "id": "6f1c2c7e-3b1a-4c55-9d5e-0a7c1f2b8e41",
  "station": "Secunderabad",
  "date": "2026-12-23",
  "time": "18:30",
  "meet": "Hostel main gate",
  "members": ["Asha"],
  "seats": 1,
  "pickups": { "Asha": "17.43,78.50" },
  "ttl": 1798290000
}
```

## Data model

One DynamoDB table, one item per ride group.

| Attribute | Example | Meaning |
|---|---|---|
| `id` (partition key) | `6f1c2c7e-...` | UUID |
| `station` | `Secunderabad` | Destination station |
| `date`, `time` | `2026-12-23`, `18:30` | When the auto leaves (IST) |
| `meet` | `Hostel main gate` | Default meeting point |
| `members` | `["Asha", "Ravi"]` | Up to three students |
| `seats` | `2` | Seats filled |
| `pickups` | `{"Asha": "17.43,78.50"}` | Approximate pickup area per member, about 1 km |
| `ttl` | `1798290000` | Unix time after which DynamoDB deletes the item |

## Repository structure

```
frostforge-winterhacks-2026/
├── frontend/                  # Plain HTML, CSS and JavaScript (no build step)
│   ├── index.html             # Find your ride: trip form, pickup, Santa scene
│   ├── groups.html            # Matching groups with a Join button
│   ├── nomatch.html           # No group found, create a new one
│   ├── joined.html            # Live member list, trip card and countdown
│   ├── signin.html / signup.html
│   ├── common.js              # API address, accounts, request helper, effects
│   ├── auth.js, index.js, groups.js, joined.js
│   ├── style.css, santa.html
│   └── sw.js, offline.html, manifest.webmanifest, icons/   # PWA
├── backend/
│   ├── lambda_function.py     # The whole API (Python 3.12, boto3)
│   ├── template.yaml          # AWS SAM: HTTP API + Lambda + DynamoDB + IAM
│   ├── tests/test_lambda.py   # Unit tests with a mocked DynamoDB
│   └── requirements-dev.txt
├── docs/architecture.png      # Architecture diagram
├── amplify.yml                # Amplify Hosting build settings
├── DEPLOY.md                  # Step by step backend deploy guide (console or SAM)
├── LICENSE
└── README.md
```

## Getting started

### 1. Deploy the backend (AWS SAM)

```bash
cd backend
sam build
sam deploy --guided        # stack name: gate-pass-home, region: us-east-1
```

Copy the `ApiUrl` output into `API` in `frontend/common.js` (no slash at the end). To create everything by hand in the console instead, follow [`DEPLOY.md`](DEPLOY.md).

### 2. Host the frontend (AWS Amplify)

Connect this repository to **AWS Amplify Hosting** and choose the monorepo option with the app root `frontend`. Amplify reads [`amplify.yml`](amplify.yml) and publishes the folder as it is. Then set the `AllowedOrigin` parameter of the SAM stack to your Amplify domain, so only your site can call the API.

### 3. Run the frontend locally

```bash
cd frontend
npm start                  # then open http://localhost:5173/signin.html
npm run check              # syntax check of every script
```

Open it over `http://localhost` or `https`, because password hashing needs a secure page.

### 4. Clean up after judging

```bash
cd backend
sam delete                 # removes the stack: API, function and table
```

## Configuration

| Setting | Where | Default | Description |
|---|---|---|---|
| `API` | `frontend/common.js` | the deployed Invoke URL | API Gateway address, no trailing slash |
| `MAX_SEATS` | `frontend/common.js` | `3` | Seats per auto (matches `MAX` in the Lambda) |
| `TABLE_NAME` | Lambda environment | `winterhacks-groups` | DynamoDB table name. The SAM template sets it automatically |
| `AllowedOrigin` | SAM parameter | `*` | Website allowed to call the API. Set it to the Amplify URL after testing |
| Memory and timeout | `backend/template.yaml` | 256 MB, 10 s | Lambda settings |

## Testing

The Lambda has 12 unit tests that run against a mocked DynamoDB table, so no AWS account is needed. They cover creating and finding groups, the 30 minute window, joining until full, the exact `Group full` reply, duplicate names, unknown groups, pickup rounding and every input check.

```bash
cd backend
pip install -r requirements-dev.txt
python -m pytest tests -v
```

## Privacy and security

What is built in:

- **No exact location on the server.** The browser rounds the pickup to two decimals (about 1 km) before sending it, the Lambda rounds it again, and it only accepts points inside a Hyderabad bounding box.
- **Server-side validation** of every field: station allow-list, date window, name length and pickup range.
- **Least-privilege IAM.** The function can only use the `winterhacks-groups` table.
- **Self-cleaning data.** DynamoDB TTL deletes each group a day after it leaves.
- **No secrets in the repository.** The frontend holds only the public API address.
- **Passwords are never stored as plain text.** Accounts are salted and hashed with PBKDF2 (SHA-256, 120,000 iterations) in the browser.

What to know about location: the exact position stays in the rider's browser. The small pickup preview map is an OpenStreetMap embed, which receives the position to draw the map. If the rider taps **Send to driver**, their own pin is included in the WhatsApp message they choose to send.

Known limits of this demo:

- Accounts live in the browser (`localStorage`), so they are not shared between devices and are not real server-side security.
- The API has no authorizer, and CORS is open until `AllowedOrigin` is set to the Amplify domain.
- Matching uses a filtered table Scan, which is fine at hostel scale.

## Design decisions

- **Atomic joining.** The join is a single `UpdateItem` with a condition: the group exists, `seats < 3` and the name is not already in `members`. DynamoDB checks and writes in one step, so a seat can never be given out twice.
- **Serverless and pay per use.** Lambda, API Gateway and on-demand DynamoDB cost nothing when idle, and TTL keeps the table small without a cleanup job.
- **Reliable on a phone.** Requests time out after 15 seconds with a clear message, buttons are disabled while a request runs so a double tap cannot send twice, polling pauses in a background tab, and the app says when the connection drops.
- **Fast, simple frontend.** No frameworks and no build step. The service worker loads pages network first so updates arrive, and serves scripts and styles from cache for an instant start.
- **Infrastructure as code.** The whole backend is recreated from `template.yaml` with one command.

## Roadmap

| Today | Next step |
|---|---|
| Accounts saved in the browser | Amazon Cognito for sign in and a JWT authorizer on the API |
| CORS open until locked to the Amplify domain | Restrict CORS, add throttling and AWS WAF |
| Matching by a filtered Scan | Global secondary index on station and date |
| Members learn a group is full by polling | Push notification with Amazon SNS when the last seat is taken |
| Hyderabad stations and one default meeting point | More cities, hostels and fare estimates |

## Judging criteria

| Criterion | Where to look |
|---|---|
| **Idea and impact** | A real seasonal problem: cheaper and safer rides home at the start of winter break |
| **Built on AWS** | Amplify, API Gateway, Lambda and DynamoDB working together, defined in `backend/template.yaml` and shown in the demo video |
| **Design and usability** | One clear path in four steps, forms that fit one screen, privacy built in, installable on a phone |
| **Execution** | Real matching, atomic joining, live updates, countdown, route sharing and an offline page, backed by unit tests |
| **Demo video** | A student using the live app, shown next to the AWS console (API Gateway routes, Lambda code and the DynamoDB table) |

## AI tools used

**Claude (Anthropic)** was used as a coding and writing assistant for parts of the frontend, the Lambda function, the SAM template, the tests and this documentation. The author chose the idea, reviewed the code, deployed the AWS resources in their own account and tested the result.

## Credits and licences

| Item | Use | Licence or credit |
|---|---|---|
| OpenStreetMap | Embedded map preview of the pickup point | Map data (c) OpenStreetMap contributors, ODbL |
| Google Maps | Embedded map on the trip card and the route link | Google Maps embed and link terms |
| WhatsApp click-to-chat (`wa.me`) | Sends the trip text to the auto driver | WhatsApp terms |
| Great Vibes and Inter typefaces | Text in the Santa scene, via Google Fonts | SIL Open Font License |
| boto3, AWS SAM, pytest, moto | Lambda data access, deployment and tests | Apache License 2.0 (boto3, SAM), MIT (pytest), Apache License 2.0 (moto) |

The frontend uses no frameworks or UI libraries. The Santa scene, snowfall, aurora and illustrations are drawn in HTML, CSS and SVG inside this repository. The project was started and written during Winter Hacks 2026, after the 17 December start time.

## Author and licence

Built by **Shaik Majid Ali** for Winter Hacks 2026.

Released under the **MIT License**. See [`LICENSE`](LICENSE).
