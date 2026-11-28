package com.jansetu.workforce;

import com.jansetu.workforce.config.UserClaimsPrincipal;
import com.jansetu.workforce.constant.RoleEnum;
import com.jansetu.workforce.entity.IssueMasterEntity;
import com.jansetu.workforce.pojo.req.AdminDiscardReq;
import com.jansetu.workforce.pojo.req.AdminDismissReq;
import com.jansetu.workforce.repository.interfaces.AdminGovernanceRepository;
import com.jansetu.workforce.repository.interfaces.WorkforceIssueRepository;
import com.jansetu.workforce.service.helper.EventBridgePublisher;
import com.jansetu.workforce.service.impl.AdminServiceImpl;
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
class AdminServiceImplTest {

    @Mock AdminGovernanceRepository adminRepo;
    @Mock WorkforceIssueRepository issueRepo;
    @Mock EventBridgePublisher eventHelper;

    @Test
    void discardPurgesAndDismissReopensToWorkInProgress() {
        var issue = new IssueMasterEntity(
                "MUM-KW-RD-2026-0043", "RED_FLAGGED", "RD", "Roads & Bridges", "Crack", "HIGH",
                "SV Road", 19.12, 72.84, "MUM", "MUM_KW", "Ward K-West Office", "URBAN",
                "dept_1", "off_1", "cit_1", 1, 1, 48, Instant.now().plusSeconds(3600).getEpochSecond(),
                Instant.now().plusSeconds(3600).toString(), Instant.now().toString(), null, null,
                null, null, null, "IMAGE", "p/b.webp", "p/bt.webp", null, false, List.of()
        );
        when(issueRepo.findIssueBySemanticId("MUM-KW-RD-2026-0043")).thenReturn(Optional.of(issue));

        var svc = new AdminServiceImpl(adminRepo, issueRepo, eventHelper, 10);
        var admin = new UserClaimsPrincipal("ankita_1", RoleEnum.ADMIN, "ALL", "ALL_OFFICES", "ALL");

        var discardRes = svc.discardFlaggedIssue(admin, "MUM-KW-RD-2026-0043", new AdminDiscardReq("FAKE_UPLOAD", "AI spoof detected", true));
        assertEquals("DISCARDED", discardRes.newStatus());
        verify(adminRepo).discardRedFlaggedIssue(eq(issue), eq("FAKE_UPLOAD"), anyString(), eq(true), anyString(), anyString(), anyLong());
        verify(eventHelper).publishDomainEvent(eq("issue.purged"), anyMap());

        var dismissRes = svc.dismissRedFlag(admin, "MUM-KW-RD-2026-0043", new AdminDismissReq("Valid citizen issue, resume work"));
        assertEquals("WORK_IN_PROGRESS", dismissRes.newStatus());
        verify(adminRepo).dismissRedFlagToWorkInProgress(eq(issue), anyString(), anyString(), anyString(), anyLong());
    }
}
