class DynamoKeys:
    """Single-table DynamoDB key builders mirroring shared/contracts/dynamoKeys.ts and Part 1."""

    @staticmethod
    def issue_pk(semantic_id: str) -> str:
        return f"ISSUE#{semantic_id}"

    @staticmethod
    def meta_sk() -> str:
        return "METADATA"

    @staticmethod
    def office_index_sk() -> str:
        return "OFFICE_INDEX"

    @staticmethod
    def red_flag_sk() -> str:
        return "RED_FLAG"

    @staticmethod
    def dept_gsi1_pk(dept_code: str, district_code: str) -> str:
        return f"DEPT#{dept_code}#{district_code}"

    @staticmethod
    def office_gsi1_pk(office_id: str) -> str:
        return f"OFFICE#{office_id}"

    @staticmethod
    def fraud_queue_gsi1_pk() -> str:
        return "ADMIN#FRAUD_QUEUE"

    @staticmethod
    def geo_gsi2_pk(geohash5: str) -> str:
        return f"GEO#{geohash5}"

    @staticmethod
    def sla_gsi3_pk() -> str:
        return "SLA#PENDING"

    @staticmethod
    def counter_pk(dist: str, office: str, dept: str, year: int) -> str:
        return f"COUNTER#{dist}-{office}-{dept}-{year}"

    @staticmethod
    def media_pk(tracking_id: str) -> str:
        return f"MEDIA#{tracking_id}"

    @staticmethod
    def media_meta_sk() -> str:
        # Matches Part 1 MediaMetaEntity.SK ("META")
        return "META"

    @staticmethod
    def phash_cache_pk(phash: str) -> str:
        return f"CACHE#PHASH#{phash}"

    @staticmethod
    def phash_cache_sk() -> str:
        return "CACHE"

    @staticmethod
    def global_config_pk() -> str:
        return "CONFIG#GLOBAL"
