import os
import time

from src.entity.models import SocialPostResult
from src.client.twitter_client import TwitterSocialClient
from src.repository.interfaces.escalation_repo import IEscalationRepository
from src.service.helper.template_builder import build_tier4_tweet_text
from src.service.interfaces.social_escalation_service import ISocialEscalationService


class SocialEscalationServiceImpl(ISocialEscalationService):
    def __init__(self, repo: IEscalationRepository, twitter_client: TwitterSocialClient) -> None:
        self.repo = repo
        self.twitter = twitter_client
        self.hourly_cap = int(os.getenv("DISTRICT_HOURLY_SOCIAL_CAP", "10"))

    def evaluate_and_escalate(self, semantic_issue_id: str, trigger_reason: str) -> SocialPostResult:
        issue = self.repo.get_issue_state(semantic_issue_id)
        if not issue:
            return SocialPostResult(posted=False, skipped_reason="ISSUE_NOT_FOUND")

        if issue.status not in ("REPORTED", "WORK_ASSIGNED", "WORK_IN_PROGRESS", "REOPENED"):
            return SocialPostResult(posted=False, skipped_reason=f"STATUS_{issue.status}")

        if trigger_reason == "UNVIEWED_24H" and issue.viewed_at:
            return SocialPostResult(posted=False, skipped_reason="ALREADY_VIEWED")

        # Gate 2: Admin Emergency Social Kill-Switch
        if self.repo.is_social_kill_switch_paused():
            return SocialPostResult(posted=False, skipped_reason="SOCIAL_PAUSED_BY_KILL_SWITCH")

        # Gate 3: Conditional idempotent lock prevents duplicate tweets
        if not self.repo.acquire_social_trigger_lock(semantic_issue_id, trigger_reason):
            return SocialPostResult(posted=False, skipped_reason="ALREADY_ESCALATED_OR_LOCKED")

        # Gate 4: District hourly flood cap (10 posts / hour / district)
        if not self.repo.increment_district_hourly_social_cap(issue.district_code, self.hourly_cap):
            return SocialPostResult(posted=False, skipped_reason="DISTRICT_HOURLY_CAP_REACHED")

        # Gate 5 & 6: Format Tier-4 tweet, attach processed media, publish & audit
        caption = build_tier4_tweet_text(issue, trigger_reason)
        media_key = issue.thumbnail_key or issue.processed_key
        media_tuple = self.repo.download_media_bytes(media_key)
        post_url, is_dry_run = self.twitter.post_civic_escalation(semantic_issue_id, caption, media_tuple)

        self.repo.record_social_post_audit(
            semantic_issue_id=semantic_issue_id,
            trigger_reason=trigger_reason,
            post_url=post_url,
            caption=caption,
            platform="TWITTER_X",
            dry_run=is_dry_run,
        )

        return SocialPostResult(
            posted=True,
            skipped_reason="",
            post_url=post_url,
            dry_run=is_dry_run,
            metadata={"caption": caption, "districtCode": issue.district_code},
        )

    def run_periodic_sla_sweep(self) -> dict[str, int]:
        now_epoch = int(time.time())
        breached_ids = self.repo.query_breached_sla_issues(now_epoch)
        posted_count = 0
        skipped_count = 0

        for semantic_id in breached_ids:
            res = self.evaluate_and_escalate(semantic_id, "SLA_BREACHED")
            if res.posted:
                posted_count += 1
            else:
                skipped_count += 1

        return {"checked": len(breached_ids), "posted": posted_count, "skipped": skipped_count}
