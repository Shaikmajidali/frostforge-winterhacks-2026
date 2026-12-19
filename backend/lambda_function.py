"""
Gate Pass Home: ride-group API (AWS Lambda behind API Gateway HTTP API, data in DynamoDB).

Routes:
  GET  /groups?station=&date=&time=   groups leaving within 30 minutes of the given time
  POST /groups                        create a group (the creator takes the first seat)
  POST /groups/{id}/join              take a seat in a group

Only an approximate pickup area (about 1 km) is ever stored, never an exact location.
"""
import json
import os
import uuid
from datetime import datetime, timedelta, timezone

import boto3
from boto3.dynamodb.conditions import Attr
from botocore.exceptions import ClientError

table = boto3.resource("dynamodb").Table(os.environ.get("TABLE_NAME", "winterhacks-groups"))
STATIONS = [
    "Secunderabad",
    "Kacheguda",
    "Nampally",
    "Begumpet",
    "Lingampalli",
    "Hitec City",
    "Malkajgiri",
    "Sanathnagar",
    "Moula Ali",
    "Cherlapalli",
    "Falaknuma",
    "Vidyanagar",
]
IST = timezone(timedelta(hours=5, minutes=30))
MAX = 3


def reply(code, body):
    return {"statusCode": code, "headers": {"Content-Type": "application/json"},
            "body": json.dumps(body, default=int)}


def text(data, key):
    value = data.get(key)
    return value.strip() if isinstance(value, str) else ""


def read_trip(data):
    station, date, time = text(data, "station"), text(data, "date"), text(data, "time")
    when = datetime.strptime(f"{date} {time}", "%Y-%m-%d %H:%M")
    if station not in STATIONS or len(date) != 10 or len(time) != 5:
        raise ValueError
    if when.replace(tzinfo=IST) < datetime.now(IST):
        raise ValueError
    if when.date() > (datetime.now(IST) + timedelta(days=25)).date():
        raise ValueError
    return station, date, time, when


def read_name(data):
    name = text(data, "name").capitalize()
    if not 1 <= len(name) <= 20:
        raise ValueError
    return name


def read_pickup(data):
    value = data.get("pickup")
    if value in (None, ""):
        return None
    lat, lng = (float(x) for x in str(value).split(","))
    if not (16.8 <= lat <= 18.1 and 77.9 <= lng <= 79.3):  # Hyderabad area only
        raise ValueError
    return f"{lat:.2f},{lng:.2f}"  # rounded to about 1 km, so no exact spot is stored


def lambda_handler(event, context):
    try:
        method = event["requestContext"]["http"]["method"]
        group_id = (event.get("pathParameters") or {}).get("id")

        if method == "GET":
            station, date, _, when = read_trip(event.get("queryStringParameters") or {})
            args = {"FilterExpression": Attr("station").eq(station) & Attr("date").eq(date)}
            items = []
            while True:
                page = table.scan(**args)
                items += page["Items"]
                if "LastEvaluatedKey" not in page:
                    break
                args["ExclusiveStartKey"] = page["LastEvaluatedKey"]
            near = [g for g in items if abs((datetime.strptime(
                f"{g['date']} {g['time']}", "%Y-%m-%d %H:%M") - when).total_seconds()) <= 1800]
            return reply(200, sorted(near, key=lambda g: g["time"]))

        data = json.loads(event.get("body") or "{}")
        if not isinstance(data, dict):
            raise ValueError
        name = read_name(data)

        if not group_id:
            station, date, time, when = read_trip(data)
            pickup = read_pickup(data)
            # "ttl" lets DynamoDB delete the group a day after it leaves (turn on TTL for this attribute)
            expires = int((when.replace(tzinfo=IST) + timedelta(days=1)).timestamp())
            group = {"id": str(uuid.uuid4()), "station": station, "date": date, "time": time,
                     "meet": "Hostel main gate", "members": [name], "seats": 1,
                     "pickups": {name: pickup} if pickup else {}, "ttl": expires}
            table.put_item(Item=group)
            return reply(201, group)

        pickup = read_pickup(data)
        try:
            expression = "SET #m = list_append(#m, :new), #s = #s + :one"
            names = {"#m": "members", "#s": "seats"}
            values = {":new": [name], ":name": name, ":one": 1, ":max": MAX}
            if pickup:  # keep each member's approximate pickup area, by name
                table.update_item(Key={"id": group_id}, UpdateExpression="SET #p = if_not_exists(#p, :empty)",
                                  ConditionExpression="attribute_exists(id)",
                                  ExpressionAttributeNames={"#p": "pickups"}, ExpressionAttributeValues={":empty": {}})
                expression += ", #p.#n = :pick"
                names.update({"#p": "pickups", "#n": name})
                values[":pick"] = pickup
            result = table.update_item(
                Key={"id": group_id},
                UpdateExpression=expression,
                ConditionExpression="attribute_exists(id) AND #s < :max AND NOT contains(#m, :name)",
                ExpressionAttributeNames=names,
                ExpressionAttributeValues=values,
                ReturnValues="ALL_NEW")
            return reply(200, result["Attributes"])
        except ClientError as error:
            if error.response["Error"]["Code"] != "ConditionalCheckFailedException":
                raise
            group = table.get_item(Key={"id": group_id}).get("Item")
            if not group:
                return reply(404, {"message": "Group not found."})
            if name in group["members"]:
                return reply(409, {"message": "This name is already in the group."})
            return reply(409, {"message": "Group full"})

    except ValueError:
        return reply(400, {"message": "Check your details and try again."})
    except Exception as error:
        print(error)
        return reply(500, {"message": "Something went wrong. Try again."})
