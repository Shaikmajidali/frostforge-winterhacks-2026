# Gate Pass Home: Testing Status

The backend has **12 automated tests that pass**, and the app was tested by hand on a laptop and a phone.

| Kind | What was tested |
|---|---|
| Automated (pytest with moto, a mocked DynamoDB) | Creating a group rounds the pickup to about 1 km and sets the `ttl`; finding groups within 30 minutes; joining until the group is full; the same name cannot join twice; an unknown group returns 404; invalid input is rejected; a date more than 25 days ahead is rejected; bad JSON is rejected |
| Local testing (VS Code and a local server) | Every screen and form, run by Ghouse Moinuddin before each deploy |
| Deployed app | Sign up, find a ride, create and join a group, and the trip card, on a laptop and on an Android phone, with two accounts joining the same group |

## Status

| Area | Status |
|---|---|
| Backend automated tests (12) | Passing |
| Local manual testing | Done before each deploy |
| Deployed app on laptop | Tested |
| Deployed app on Android phone | Tested with two accounts in one group |
| Amplify deployments | 3 of 3 Succeeded |
| Live app | Running on Amplify (691 requests in the last 24 hours at the time of the console screenshot) |

## Run the automated tests

```bash
pip install pytest moto boto3
pytest
```

The full test cases are in `docs/TESTING.md` in the repository.
