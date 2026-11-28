package com.jansetu.workforce.repository.interfaces;

import com.jansetu.workforce.entity.IssueMasterEntity;
import com.jansetu.workforce.entity.KillSwitchConfigEntity;
import com.jansetu.workforce.entity.RedFlagQueueEntity;

import java.util.List;
import java.util.Map;

public interface AdminGovernanceRepository {
    List<RedFlagQueueEntity> listPendingRedFlags();
    KillSwitchConfigEntity getKillSwitchConfig();
    KillSwitchConfigEntity updateKillSwitchConfig(boolean paused, String reason, String updatedBy, String nowIso);
    int getReporterReputationScore(String reportedByUserId);
    void discardRedFlaggedIssue(IssueMasterEntity issue, String discardReason, String auditNotes,
                                boolean penalizeReporter, String adminName, String nowIso, long nowEpoch);
    void dismissRedFlagToWorkInProgress(IssueMasterEntity issue, String auditNotes, String adminName, String nowIso, long nowEpoch);
    int getDistrictHourlySocialPostsUsed(String districtCode);
    List<Map<String, Object>> loadJurisdictionDirectoryRows();
}
