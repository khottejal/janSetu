import json
import hashlib
import os
import boto3
from botocore.exceptions import ClientError

REGION = os.getenv("AWS_REGION", "ap-south-1")
STACK_NAME = os.getenv("STACK_NAME", "jansetu-base-dev")

cf = boto3.client("cloudformation", region_name=REGION)
ddb = boto3.resource("dynamodb", region_name=REGION)
cognito = boto3.client("cognito-idp", region_name=REGION)
s3 = boto3.client("s3", region_name=REGION)


def seed_office_directory_s3(bucket_name: str):
    seed_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "seed-data", "aaple_sarkar")
    if not os.path.isdir(seed_dir):
        print(f"Skipping S3 office directory seed: {seed_dir} not found")
        return
    uploaded = 0
    for fname in sorted(os.listdir(seed_dir)):
        if fname.endswith(".json"):
            fpath = os.path.join(seed_dir, fname)
            s3.upload_file(fpath, bucket_name, f"reference/aaple_sarkar/{fname}", ExtraArgs={"ContentType": "application/json"})
            uploaded += 1
    print(f"Uploaded {uploaded} partitioned office-directory JSON files to s3://{bucket_name}/reference/aaple_sarkar/")


def get_stack_outputs(stack_name: str) -> dict:
    resp = cf.describe_stacks(StackName=stack_name)
    return {o["OutputKey"]: o["OutputValue"] for o in resp["Stacks"][0]["Outputs"]}


def seed_global_config(table):
    table.put_item(Item={
        "PK": "CONFIG#GLOBAL",
        "SK": "SOCIAL_KILL_SWITCH",
        "paused": False,
        "updatedBy": "SYSTEM_SEED",
        "reason": "Initial Step Zero baseline"
    })
    print("Seeded CONFIG#GLOBAL / SOCIAL_KILL_SWITCH (paused=False)")


def upsert_officer_in_cognito(pool_id: str, email: str, password: str, attrs: dict):
    user_attrs = [
        {"Name": "email", "Value": email},
        {"Name": "email_verified", "Value": "true"},
        {"Name": "custom:role", "Value": attrs["role"]},
        {"Name": "custom:deptCode", "Value": attrs["deptCode"]},
        {"Name": "custom:officeId", "Value": attrs["officeId"]},
        {"Name": "custom:districtCode", "Value": attrs["districtCode"]},
    ]
    try:
        resp = cognito.admin_create_user(
            UserPoolId=pool_id,
            Username=email,
            UserAttributes=user_attrs,
            MessageAction="SUPPRESS",
        )
        sub = next(a["Value"] for a in resp["User"]["Attributes"] if a["Name"] == "sub")
    except ClientError as e:
        if e.response["Error"]["Code"] != "UsernameExistsException":
            raise
        existing = cognito.admin_get_user(UserPoolId=pool_id, Username=email)
        sub = next(a["Value"] for a in existing["UserAttributes"] if a["Name"] == "sub")

    cognito.admin_set_user_password(
        UserPoolId=pool_id,
        Username=email,
        Password=password,
        Permanent=True,
    )
    return sub


def upsert_citizen_in_cognito(pool_id: str, phone: str, password: str):
    try:
        resp = cognito.admin_create_user(
            UserPoolId=pool_id,
            Username=phone,
            UserAttributes=[
                {"Name": "phone_number", "Value": phone},
                {"Name": "phone_number_verified", "Value": "true"},
            ],
            MessageAction="SUPPRESS",
        )
        sub = next(a["Value"] for a in resp["User"]["Attributes"] if a["Name"] == "sub")
    except ClientError as e:
        if e.response["Error"]["Code"] != "UsernameExistsException":
            raise
        existing = cognito.admin_get_user(UserPoolId=pool_id, Username=phone)
        sub = next(a["Value"] for a in existing["UserAttributes"] if a["Name"] == "sub")

    cognito.admin_set_user_password(
        UserPoolId=pool_id, Username=phone, Password=password, Permanent=True
    )
    return sub


def main():
    outputs = get_stack_outputs(STACK_NAME)
    table = ddb.Table(outputs["DynamoTableName"])

    seed_global_config(table)
    seed_office_directory_s3(outputs["ProcessedBucketName"])

    # 1. Seed Demo Citizen
    citizen_phone = "+919820012345"
    citizen_sub = upsert_citizen_in_cognito(outputs["CitizenPoolId"], citizen_phone, "DemoCitizen#2026")
    table.put_item(Item={
        "PK": f"USER#{citizen_sub}",
        "SK": "PROFILE",
        "role": "CITIZEN",
        "phoneHash": hashlib.sha256(f"jansetu:{citizen_phone}".encode()).hexdigest(),
        "reputationScore": 100,
    })
    print(f"Seeded Citizen user: {citizen_phone} (sub={citizen_sub})")

    # 2. Seed Demo Officer / Head / JE / Admin Accounts (Clean officeId — NO OFFICE# prefix!)
    officers = [
        ("sunil.desai@mcgm.gov.in", "SecurePassword#2026", {
            "officerId": "off_sunil_desai_ce", "name": "Sunil Desai",
            "designation": "Chief Engineer (Roads & Bridges)", "role": "DEPT_HEAD",
            "deptCode": "RD", "officeId": "ALL_OFFICES", "districtCode": "MUM"
        }),
        ("sneha.kulkarni@mcgm.gov.in", "SecurePassword#2026", {
            "officerId": "off_sneha_kulkarni_amc", "name": "Dr. Sneha Kulkarni, IAS",
            "designation": "Assistant Municipal Commissioner", "role": "OFFICE_HEAD",
            "deptCode": "ALL", "officeId": "MUM_KW", "districtCode": "MUM"
        }),
        ("santosh.jadhav@mcgm.gov.in", "SecurePassword#2026", {
            "officerId": "off_santosh_jadhav_je", "name": "Santosh Jadhav",
            "designation": "Junior Engineer (Roads - K-West)", "role": "FIELD_JE",
            "deptCode": "RD", "officeId": "MUM_KW", "districtCode": "MUM"
        }),
        ("manoj.kamble@mcgm.gov.in", "SecurePassword#2026", {
            "officerId": "off_manoj_kamble_je", "name": "Manoj Kamble",
            "designation": "Junior Engineer (Highways / Ward K-West)", "role": "FIELD_JE",
            "deptCode": "RD", "officeId": "MUM_KW", "districtCode": "MUM"
        }),
        ("water.head@mcgm.gov.in", "SecurePassword#2026", {
            "officerId": "off_water_head_mum", "name": "A. V. Kulkarni",
            "designation": "Chief Hydraulic Engineer", "role": "DEPT_HEAD",
            "deptCode": "WS", "officeId": "ALL_OFFICES", "districtCode": "MUM"
        }),
        ("ankita.mehta@jansetu.in", "SecurePassword#2026", {
            "officerId": "off_ankita_mehta_admin", "name": "Ankita Mehta",
            "designation": "Platform Fraud & Crisis Admin", "role": "ADMIN",
            "deptCode": "ALL", "officeId": "ALL_OFFICES", "districtCode": "ALL"
        }),
    ]

    for email, pwd, meta in officers:
        sub = upsert_officer_in_cognito(outputs["OfficerPoolId"], email, pwd, meta)
        table.put_item(Item={
            "PK": f"USER#{sub}",
            "SK": "PROFILE",
            "GSI1_PK": f"TEAM#{meta['deptCode']}#{meta['districtCode']}",
            "GSI1_SK": f"{meta['role']}#{meta['officeId']}#{meta['officerId']}",
            "email": email,
            **meta
        })
        print(f"Seeded {meta['role']}: {email} (officeId={meta['officeId']})")

    # 3. Export shared .env.aws file so all services have identical AWS IDs
    env_lines = [f"{k}={v}" for k, v in outputs.items()]
    env_out = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), ".env.aws.example")
    with open(env_out, "w", encoding="utf-8") as f:
        f.write("\n".join(env_lines) + "\n")
    print(f"Exported stack outputs to {env_out}")


if __name__ == "__main__":
    main()
