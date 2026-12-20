# Gate Pass Home: Developer and Deploy Guide

How the project is built, run and deployed. The live app and the repository are linked at the bottom.

## Stack

| Layer | Technology |
|---|---|
| Frontend | HTML, CSS, JavaScript and CSS animation. No frameworks or UI libraries |
| Backend | Python on AWS Lambda behind an API Gateway HTTP API |
| Database | Amazon DynamoDB, table `winterhacks-groups` |
| Hosting | AWS Amplify Hosting, deployed from GitHub on every push |
| Infrastructure as code | AWS SAM, `backend/template.yaml` |
| Tests | pytest with moto (mocked DynamoDB) |

## AWS resources

| Resource | Name or setting |
|---|---|
| Region | us-east-1 |
| API Gateway HTTP API | `winterhacks-api`, routes `GET /groups`, `POST /groups`, `POST /groups/{id}/join` |
| API Gateway CORS | Only the Amplify domain. Methods GET, POST and OPTIONS |
| Lambda function | `winterhacks-gatepass` (Python), trigger: API Gateway |
| Lambda setting | `TABLE_NAME`, defaults to `winterhacks-groups` |
| DynamoDB table | `winterhacks-groups`, partition key `id`, on-demand capacity, TTL attribute `ttl` |
| IAM | Inline policy on the Lambda role: GetItem, PutItem, UpdateItem and Scan on this table only |
| Logs | CloudWatch Logs for the Lambda |

## Deploy the backend

The whole backend can be created from the SAM template. Run these from the repository root (adjust if your folder layout differs):

```bash
cd backend
sam build
sam deploy --guided
```

`sam deploy --guided` asks for a stack name and region (we used us-east-1) and prints the API URL when it finishes.

## Deploy the frontend

1. In the AWS console, open AWS Amplify and connect the GitHub repository.
2. Select the branch to deploy.
3. Every push to that branch triggers a new deployment. We have three deployments, all Succeeded.
4. Set the API Gateway CORS origin to the Amplify domain: `https://frostforge-winterhacks-2026.amplify.app`.
5. Make sure the frontend points to your API Gateway URL.

## Run tests

```bash
pip install pytest moto boto3
pytest
```

Run `pytest` from the folder that contains the backend tests. The tests use a mocked DynamoDB, so they need no AWS account. See [Testing-Status.md](Testing-Status.md).

## Run the frontend locally

Serve the frontend folder with any local static server, for example the one in VS Code, and open it in a browser. The app calls the deployed API unless you change its API URL.

## Security notes

- Never commit AWS keys or passwords to the public repository.
- Keep configuration such as the table name in Lambda environment variables (`TABLE_NAME`).
- The Lambda has only the four DynamoDB actions it needs, on one table.
- Delete unused AWS resources after judging to avoid costs.

## Links

- Live app: [frostforge-winterhacks-2026.amplify.app](https://frostforge-winterhacks-2026.amplify.app)

- Repository: [Shaikmajidali/frostforge-winterhacks-2026](https://github.com/Shaikmajidali/frostforge-winterhacks-2026)
- Licence: MIT

- Youtube-[https://youtu.be/OBxEYTehTu8?si=WrGwYb_oismJBtfD]