from decimal import Decimal
import io
import os
import time
from typing import Any, Dict, Optional
import boto3
from botocore.exceptions import BotoCoreError, ClientError
from PIL import Image
from app.repository.interfaces.semantic_cache_interface import ISemanticCacheRepo
from app.shared_contracts.dynamo_keys import DynamoKeys


def compute_average_phash(image_bytes: bytes) -> str:
    """Computes a 64-bit average perceptual hash (hex) using Pillow."""
    with Image.open(io.BytesIO(image_bytes)) as img:
        small = img.convert("L").resize((8, 8), Image.Resampling.LANCZOS)
        pixels = list(small.getdata())
        avg = sum(pixels) / len(pixels)
        bits = "".join("1" if p >= avg else "0" for p in pixels)
        return f"{int(bits, 2):016x}"


def _float_to_decimal(obj: Any) -> Any:
    if isinstance(obj, float):
        return Decimal(str(round(obj, 4)))
    if isinstance(obj, dict):
        return {k: _float_to_decimal(v) for k, v in obj.items()}
    if isinstance(obj, list):
        return [_float_to_decimal(v) for v in obj]
    return obj


def _decimal_to_float(obj: Any) -> Any:
    if isinstance(obj, Decimal):
        return float(obj)
    if isinstance(obj, dict):
        return {k: _decimal_to_float(v) for k, v in obj.items()}
    if isinstance(obj, list):
        return [_decimal_to_float(v) for v in obj]
    return obj


class DynamoSemanticCacheRepo(ISemanticCacheRepo):
    def __init__(self, table=None) -> None:
        if table is not None:
            self.table = table
        else:
            region = os.getenv("AWS_REGION", "ap-south-1")
            ddb = boto3.resource("dynamodb", region_name=region)
            self.table = ddb.Table(os.getenv("DYNAMO_TABLE_NAME", "JanSetuMasterTable-dev"))

    def lookup_by_phash(self, phash: str) -> Optional[Dict[str, Any]]:
        try:
            resp = self.table.get_item(
                Key={"PK": DynamoKeys.phash_cache_pk(phash), "SK": DynamoKeys.phash_cache_sk()}
            )
        except (BotoCoreError, ClientError):
            return None
        item = resp.get("Item")
        if not item:
            return None
        if int(item.get("expiresAt", 0)) < int(time.time()):
            return None
        cached = item.get("cachedResult")
        return _decimal_to_float(cached) if cached is not None else None

    def put_cache_entry(
        self, phash: str, entry: Dict[str, Any], ttl_seconds: int = 86400
    ) -> None:
        try:
            self.table.put_item(
                Item={
                    "PK": DynamoKeys.phash_cache_pk(phash),
                    "SK": DynamoKeys.phash_cache_sk(),
                    "cachedResult": _float_to_decimal(entry),
                    "expiresAt": int(time.time()) + ttl_seconds,
                }
            )
        except (BotoCoreError, ClientError):
            return None
