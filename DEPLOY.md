# Gate Pass Home: backend deploy guide

## Do you need a database? Yes: one DynamoDB table

| Setting | Value |
| --- | --- |
| Table name | `winterhacks-groups` |
| Partition key | `id` (String) |
| Sort key | none |
| Capacity | On-demand |
| Region | same as the Lambda (your API URL says `us-east-1`) |
| Time to live (optional) | attribute `ttl`, so old groups delete themselves |

No other table or index is needed.

## Option 1: AWS Console (about 10 minutes)

1. **DynamoDB** -> Create table -> name and key as above -> On-demand -> Create.
   Then open the table -> Additional settings -> Time to live -> Enable -> attribute `ttl`.
2. **Lambda** -> Create function -> Python 3.12 -> paste `lambda_function.py` -> Deploy.
   Configuration -> General -> Timeout 10 seconds.
3. **Lambda permissions** -> Configuration -> Permissions -> click the role -> Add permissions -> Create inline policy (JSON):
   ```json
   {
     "Version": "2012-10-17",
     "Statement": [{
       "Effect": "Allow",
       "Action": ["dynamodb:Scan", "dynamodb:PutItem", "dynamodb:UpdateItem", "dynamodb:GetItem"],
       "Resource": "arn:aws:dynamodb:*:*:table/winterhacks-groups"
     }]
   }
   ```
4. **API Gateway** -> HTTP API -> Build -> add the Lambda integration -> add routes:
   - `GET /groups`
   - `POST /groups`
   - `POST /groups/{id}/join`
5. **CORS** (API Gateway -> CORS -> Configure):
   - Allow origin: your website address (or `*` while testing)
   - Allow methods: `GET, POST, OPTIONS`
   - Allow headers: `content-type`
6. Copy the **Invoke URL** into `API` in `frontend/common.js` (no slash at the end).

## Option 2: AWS SAM (one command, creates everything)

```
sam build
sam deploy --guided
```

Answer the questions (stack name `gate-pass-home`, region `us-east-1`).
When it finishes, copy the `ApiUrl` output into `API` in `frontend/common.js`.
If you already created a table by hand named `winterhacks-groups`, SAM makes its own new table, so there is no clash.

## Test it

Replace `API` with your Invoke URL and a future date:

```
curl -X POST "$API/groups" -H "content-type: application/json" \
  -d '{"name":"Asha","station":"Secunderabad","date":"2026-12-25","time":"18:30"}'

curl "$API/groups?station=Secunderabad&date=2026-12-25&time=18:30"
```

## Clean up after judging

Delete the stack (`sam delete`) or the table, function and API by hand.
