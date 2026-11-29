package com.jansetu.workforce;

import com.jansetu.workforce.config.UserClaimsPrincipal;
import com.jansetu.workforce.constant.ErrorCodeEnum;
import com.jansetu.workforce.constant.RoleEnum;
import com.jansetu.workforce.entity.IssueMasterEntity;
import com.jansetu.workforce.exception.WorkforceException;
import com.jansetu.workforce.pojo.req.ResolveIssueReq;
import com.jansetu.workforce.repository.interfaces.WorkforceIssueRepository;
import com.jansetu.workforce.service.helper.AnalyticsAggregatorHelper;
import com.jansetu.workforce.service.helper.EventBridgePublisher;
import com.jansetu.workforce.service.helper.RoleIsolationHelper;
import com.jansetu.workforce.service.impl.WorkforceServiceImpl;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class WorkforceServiceImplTest {

    @Mock WorkforceIssueRepository issueRepo;
    @Mock EventBridgePublisher eventHelper;

    private IssueMasterEntity sampleRoadIssue() {
        return new IssueMasterEntity(
                "MUM-KW-RD-2026-0042", "WORK_ASSIGNED", "RD", "Roads & Bridges", "Deep Pothole", "CRITICAL",
                "MG Road, Andheri West", 19.1198, 72.8465, "MUM", "MUM_KW", "Ward K-West Office", "URBAN",
                "off_sunil_desai_ce", "off_sneha_kulkarni_amc", "cit_1", 10, 2, 48,
                Instant.now().plusSeconds(3600).getEpochSecond(), Instant.now().plusSeconds(3600).toString(),
                Instant.now().toString(), null, null, "off_santosh_jadhav_je", "Santosh Jadhav", "Patch urgently",
                "IMAGE", "processed/b.webp", "processed/b_t.webp", null, false, List.of()
        );
    }

    @Test
    void enforcesCrossDepartmentForbiddenOnInboxAndResolve() {
        var svc = new WorkforceServiceImpl(issueRepo, new RoleIsolationHelper(), new AnalyticsAggregatorHelper(), eventHelper, 30.0, 50.0, 45);
        var roadsHead = new UserClaimsPrincipal("sunil_1", RoleEnum.DEPT_HEAD, "RD", "ALL_OFFICES", "MUM");

        var ex = assertThrows(WorkforceException.class,
                () -> svc.getInbox(roadsHead, null, null, "WS"));
        assertEquals(ErrorCodeEnum.CROSS_DEPARTMENT_FORBIDDEN, ex.getErrorCode());

        var waterOfficer = new UserClaimsPrincipal("water_1", RoleEnum.DEPT_HEAD, "WS", "ALL_OFFICES", "MUM");
        when(issueRepo.findIssueBySemanticId("MUM-KW-RD-2026-0042")).thenReturn(Optional.of(sampleRoadIssue()));

        var ex2 = assertThrows(WorkforceException.class,
                () -> svc.submitResolution(waterOfficer, new ResolveIssueReq("MUM-KW-RD-2026-0042", "med_1", 19.1198, 72.8465, "Done")));
        assertEquals(ErrorCodeEnum.CROSS_DEPARTMENT_FORBIDDEN, ex2.getErrorCode());
    }

    @Test
    void blocks430mResolveAndAccepts12mResolveWithEventBridgeSchedule() {
        var svc = new WorkforceServiceImpl(issueRepo, new RoleIsolationHelper(), new AnalyticsAggregatorHelper(), eventHelper, 30.0, 50.0, 45);
        var je = new UserClaimsPrincipal("off_santosh_jadhav_je", RoleEnum.FIELD_JE, "RD", "MUM_KW", "MUM");
        when(issueRepo.findIssueBySemanticId("MUM-KW-RD-2026-0042")).thenReturn(Optional.of(sampleRoadIssue()));

        // ~430m away -> MUST reject with 403 GEOFENCE_DISTANCE_EXCEEDED
        var geoEx = assertThrows(WorkforceException.class,
                () -> svc.submitResolution(je, new ResolveIssueReq("MUM-KW-RD-2026-0042", "med_after", 19.1235, 72.8475, "Fixed")));
        assertEquals(ErrorCodeEnum.GEOFENCE_DISTANCE_EXCEEDED, geoEx.getErrorCode());

        // ~12m away -> MUST accept & schedule EventBridge Evaluation
        when(issueRepo.findReadyMedia("med_after"))
                .thenReturn(Optional.of(new WorkforceIssueRepository.MediaReadyInfo("med_after", "IMAGE", "p/a.webp", "p/at.webp", "READY")));

        var res = svc.submitResolution(je, new ResolveIssueReq("MUM-KW-RD-2026-0042", "med_after", 19.11988, 72.84655, "Cold-mix filled"));
        assertEquals("PENDING_CITIZEN_VOTE", res.newStatus());
        assertTrue(res.officerDistanceMeters() <= 30.0);

        verify(issueRepo, times(1)).updatePendingCitizenVote(any(), any(), anyString(), anyDouble(), anyString(), anyString(), anyString(), anyLong());
        verify(eventHelper, times(1)).scheduleVotingEvaluation(eq("MUM-KW-RD-2026-0042"), any());
        verify(eventHelper, times(1)).publishDomainEvent(eq("resolution.submitted"), anyMap());
    }
}
