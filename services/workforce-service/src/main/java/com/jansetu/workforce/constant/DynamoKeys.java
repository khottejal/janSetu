package com.jansetu.workforce.constant;

public final class DynamoKeys {
    private DynamoKeys() {}

    public static String issuePk(String semanticIssueId) {
        return "ISSUE#" + semanticIssueId;
    }

    public static String metaSk() {
        return "METADATA";
    }

    public static String officeIndexSk() {
        return "OFFICE_INDEX";
    }

    public static String redFlagSk() {
        return "RED_FLAG";
    }

    public static String mediaPk(String trackingId) {
        return "MEDIA#" + trackingId;
    }

    public static String mediaMetaSk() {
        return "META";
    }

    public static String userPk(String userId) {
        return "USER#" + userId;
    }

    public static String profileSk() {
        return "PROFILE";
    }

    public static String deptGsi1Pk(String deptCode, String districtCode) {
        return "DEPT#" + deptCode + "#" + districtCode;
    }

    public static String officeGsi1Pk(String officeId) {
        return "OFFICE#" + stripOfficePrefix(officeId);
    }

    public static String teamGsi1Pk(String deptCode, String districtCode) {
        return "TEAM#" + deptCode + "#" + districtCode;
    }

    public static String adminFraudQueueGsi1Pk() {
        return "ADMIN#FRAUD_QUEUE";
    }

    public static String slaGsi3Pk() {
        return "SLA#PENDING";
    }

    public static String globalConfigPk() {
        return "CONFIG#GLOBAL";
    }

    public static String socialKillSwitchSk() {
        return "SOCIAL_KILL_SWITCH";
    }

    public static String stripOfficePrefix(String officeId) {
        if (officeId == null) {
            return "NONE";
        }
        return officeId.replaceFirst("^OFFICE#", "");
    }
}
