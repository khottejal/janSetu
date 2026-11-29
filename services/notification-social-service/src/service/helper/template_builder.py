from src.entity.models import EscalationIssueState


def build_tier4_tweet_text(issue: EscalationIssueState, trigger_reason: str) -> str:
    reason_label = (
        "UNVIEWED >24H"
        if trigger_reason == "UNVIEWED_24H"
        else f"SLA OVERDUE ({issue.ai_estimated_hours}h)"
    )
    handles = " ".join(issue.social_handles[:3]) if issue.social_handles else "@PMOIndia @CMOMaharashtra"
    location = issue.reported_address[:58] or issue.office_name
    text = (
        f"[URGENT ESCALATION] #{issue.semantic_issue_id} | {reason_label}\n"
        f"{issue.department_name} ({issue.office_name})\n"
        f"Loc: {location} | {issue.support_count} citizen supporters\n"
        f"{handles} #JanSetu #CivicAccountability"
    )
    return text[:278]
