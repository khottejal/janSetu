package com.jansetu.workforce.repository.interfaces;

import com.jansetu.workforce.entity.IssueMasterEntity;
import com.jansetu.workforce.entity.TeamMemberEntity;

import java.util.List;
import java.util.Optional;

public interface WorkforceIssueRepository {
    Optional<IssueMasterEntity> findIssueBySemanticId(String semanticIssueId);
    List<IssueMasterEntity> findInboxByDepartment(String deptCode, String districtCode);
    List<IssueMasterEntity> findInboxByOffice(String cleanOfficeId);
    List<TeamMemberEntity> findTeamByDepartment(String deptCode, String districtCode);
    Optional<TeamMemberEntity> findTeamMemberByOfficerId(String officerId, String deptCode, String districtCode);
    Optional<MediaReadyInfo> findReadyMedia(String trackingId);
    void markViewedIfUnset(String semanticIssueId, String viewerOfficerId, String viewedAtIso);
    void updateProgress(IssueMasterEntity issue, String status, String note, String actorName, String nowIso, long nowEpoch);
    void updateDelegation(IssueMasterEntity issue, TeamMemberEntity assignee, String directive, String actorName, String nowIso, long nowEpoch);
    void updateRedFlaggedAndEnqueue(IssueMasterEntity issue, String officerId, String officerName, String officerDesignation,
                                    String reasonCode, String explanation, String proofMediaKey,
                                    double offLat, double offLng, double distanceMeters, String nowIso, long nowEpoch);
    void updatePendingCitizenVote(IssueMasterEntity issue, MediaReadyInfo afterMedia, String officerName,
                                  double distanceMeters, String notes, String votingDeadlineIso, String nowIso, long nowEpoch);
    String presignProcessedKey(String key);

    record MediaReadyInfo(String trackingId, String mediaType, String processedKey, String thumbnailKey, String status) {}
}
