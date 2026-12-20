# Gate Pass Home: System Architecture

The browser loads the app from Amplify, then calls API Gateway. Lambda reads and writes DynamoDB and logs to CloudWatch.

![Gate Pass Home architecture, six AWS services](images/image1.png)

## Where AWS fits

AWS is the whole backend: Amplify serves the app, API Gateway receives every request, Lambda holds the logic, and DynamoDB stores the groups. Without these four services the app can only show its sign-in screen.

| AWS service | Role in Gate Pass Home |
|---|---|
| **AWS Amplify Hosting** | Hosts the frontend over https and deploys it from the GitHub repository on every push |
| **Amazon API Gateway (HTTP API)** | The public API `winterhacks-api` with three routes and CORS limited to the Amplify domain |
| **AWS Lambda (Python)** | The function `winterhacks-gatepass` validates input, finds matching groups, creates groups and joins them |
| **Amazon DynamoDB** | The table `winterhacks-groups` (partition key `id`, on-demand capacity) stores every ride group. Each item carries a `ttl` value of the ride time plus one day for automatic expiry |
| **AWS IAM** | An inline policy lets the Lambda use only this table: GetItem, PutItem, UpdateItem and Scan |
| **Amazon CloudWatch Logs** | Lambda logs for debugging |
| **AWS SAM** | `backend/template.yaml` can create the whole backend with one command |

## Request flow

1. The browser loads the frontend from Amplify Hosting.
2. The frontend calls the HTTP API in API Gateway. CORS allows only the Amplify domain.
3. API Gateway triggers the Lambda function.
4. Lambda validates the input, then reads or writes the DynamoDB table.
5. Lambda writes its logs to CloudWatch.

## API routes

| Route | What it does |
|---|---|
| `GET /groups` | Returns the groups for a station and date that leave within 30 minutes of the requested time |
| `POST /groups` | Creates a group after validating the station, date, time, name and pickup area |
| `POST /groups/{id}/join` | Adds a member with a conditional DynamoDB update. It fails with 409 if the group is full or the name is already in it |

## Design decisions

- **Atomic joining:** the join uses a conditional DynamoDB update, so two students cannot take the same last seat.
- **Privacy:** the exact pickup spot stays in the browser. Only an area about 1 km wide is saved on the server.
- **Automatic cleanup:** each group expires through the `ttl` value (ride time plus one day).
- **Least privilege:** the Lambda's IAM policy covers only the one table and four actions.
- **Accounts:** sign-in data is saved in the browser only. There is no server-side user store.

## AWS in the console

Taken on 20 December 2026 in our own AWS account (region us-east-1). The account ID is blurred.

| # | What it shows | Screenshot |
|---|---|---|
| 1 | Amplify: the live domain, the latest deployment (Succeeded) and 691 requests in the last 24 hours | ![Amplify overview](images/image10.png) |
| 2 | Amplify deployments: three deployments from the GitHub repository, all Succeeded | ![Amplify deployments](images/image11.png) |
| 3 | API Gateway: the routes of `winterhacks-api` (GET and POST on /groups, and the join route under /{id}) | ![API routes](images/image12.png) |
| 4 | API Gateway CORS: only the Amplify domain is allowed, with GET, POST and OPTIONS | ![CORS](images/image13.png) |
| 5 | Lambda: the function `winterhacks-gatepass` with API Gateway as its trigger | ![Lambda overview](images/image14.png) |
| 6 | Lambda code: reads the table name from the `TABLE_NAME` setting and defaults to `winterhacks-groups` | ![Lambda code](images/image15.png) |
| 7 | DynamoDB: the table `winterhacks-groups` is Active, with partition key `id` and on-demand capacity | ![DynamoDB table](images/image16.png) |
| 8 | DynamoDB item: a stored group with its id, date, meeting point, members, pickups and seats | ![DynamoDB item](images/image17.png) |
