package com.jansetu.workforce.constant;

public enum IssueStatusEnum {
    REPORTED,
    WORK_ASSIGNED,
    WORK_IN_PROGRESS,
    PENDING_CITIZEN_VOTE,
    CLOSED,
    REOPENED,
    RED_FLAGGED,
    DISCARDED;

    public boolean isTerminal() {
        return this == CLOSED || this == DISCARDED;
    }
}
