import os
import tempfile
import time
from pathlib import Path
from typing import Optional

import tweepy


class TwitterSocialClient:
    def __init__(self) -> None:
        self.dry_run = os.getenv("TWITTER_DRY_RUN", "true").lower() == "true"
        self.bearer_token = os.getenv("TWITTER_BEARER_TOKEN", "")
        self.api_key = os.getenv("TWITTER_API_KEY", "")
        self.api_secret = os.getenv("TWITTER_API_SECRET", "")
        self.access_token = os.getenv("TWITTER_ACCESS_TOKEN", "")
        self.access_secret = os.getenv("TWITTER_ACCESS_SECRET", "")

    def has_live_credentials(self) -> bool:
        return (
            not self.dry_run
            and bool(self.api_key and self.api_secret and self.access_token and self.access_secret)
            and self.api_key != "DRY_RUN"
        )

    def post_civic_escalation(
        self,
        semantic_issue_id: str,
        tweet_text: str,
        media_tuple: Optional[tuple[bytes, str]] = None,
    ) -> tuple[str, bool]:
        if not self.has_live_credentials():
            simulated_id = f"dry_{semantic_issue_id.replace('-', '')}_{int(time.time())}"
            return f"https://x.com/JanSetuWatch/status/{simulated_id}", True

        media_ids = None
        if media_tuple:
            raw_bytes, filename = media_tuple
            suffix = Path(filename).suffix or ".jpg"
            with tempfile.NamedTemporaryFile(suffix=suffix, delete=True) as tmp:
                tmp.write(raw_bytes)
                tmp.flush()
                auth = tweepy.OAuth1UserHandler(
                    self.api_key, self.api_secret, self.access_token, self.access_secret
                )
                v1_api = tweepy.API(auth)
                uploaded = v1_api.media_upload(filename=tmp.name)
                media_ids = [uploaded.media_id_string]

        client = tweepy.Client(
            bearer_token=self.bearer_token or None,
            consumer_key=self.api_key,
            consumer_secret=self.api_secret,
            access_token=self.access_token,
            access_token_secret=self.access_secret,
        )
        resp = client.create_tweet(text=tweet_text[:280], media_ids=media_ids)
        tweet_id = str(resp.data["id"])
        return f"https://x.com/JanSetuWatch/status/{tweet_id}", False
