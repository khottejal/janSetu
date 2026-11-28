import os
import requests


class FacebookGraphClient:
    def __init__(self) -> None:
        self.page_id = os.getenv("FB_PAGE_ID", "")
        self.access_token = os.getenv("FB_PAGE_ACCESS_TOKEN", "")

    def post_optional_notice(self, message: str) -> str:
        if not self.page_id or not self.access_token:
            return ""
        url = f"https://graph.facebook.com/v19.0/{self.page_id}/feed"
        resp = requests.post(
            url,
            data={"message": message, "access_token": self.access_token},
            timeout=5,
        )
        resp.raise_for_status()
        post_id = resp.json().get("id", "")
        return f"https://facebook.com/{post_id}" if post_id else ""
