import test from "node:test";
import assert from "node:assert/strict";
import { createVotingHandlers } from "../controller/votingController";
import { CitizenVoteRecordEntity, IssueVotingEntity } from "../entity/VotingEntities";
import { VotingException } from "../exception/VotingException";
import { IVotingRepository } from "../repository/interfaces/IVotingRepository";
import { VotingServiceImpl } from "../service/impl/VotingServiceImpl";

class MockVotingRepo implements IVotingRepository {
  public issue: IssueVotingEntity = {
    PK: "ISSUE#MUM-KW-RD-2026-0042",
    SK: "METADATA",
    semanticIssueId: "MUM-KW-RD-2026-0042",
    status: "PENDING_CITIZEN_VOTE",
    deptCode: "RD",
    departmentName: "Roads & Bridges",
    districtCode: "MUM",
    officeId: "MUM_KW",
    officeName: "Ward K-West Municipal Office",
    reportedAddress: "MG Road, Andheri West",
    mediaType: "IMAGE",
    processedKey: "images/before.webp",
    afterMediaType: "IMAGE",
    afterProcessedKey: "images/after.webp",
    afterSubmittedBy: "JE Santosh Jadhav",
    afterGeofenceMeters: 12.4,
    aiEstimatedHours: 48,
    citizenVotingDeadline: new Date(Date.now() + 3600_000).toISOString(),
    citizenVotesYes: 0,
    citizenVotesNo: 0,
  };
  public votes = new Map<string, CitizenVoteRecordEntity>();
  public finalized: {
    semanticId: string;
    newStatus: "CLOSED" | "REOPENED";
    autoVerified: boolean;
    nextDeadlineEpoch?: number;
  } | null = null;
  public events: Array<Record<string, unknown>> = [];

  async getIssueVotingState() {
    return this.issue;
  }

  async getExistingUserVote(_id: string, userId: string) {
    return this.votes.get(userId) || null;
  }

  async recordUniqueVoteTransaction(
    semanticId: string,
    userId: string,
    vote: "YES_FIXED" | "STILL_BROKEN",
    receiptHash: string
  ) {
    if (this.votes.has(userId)) {
      throw new VotingException("DUPLICATE_VOTE_BLOCKED", "Duplicate vote blocked", 409);
    }
    this.votes.set(userId, {
      PK: `ISSUE#${semanticId}`,
      SK: `VOTE#${userId}`,
      userId,
      vote,
      receiptHash,
      castAt: new Date().toISOString(),
    });
    if (vote === "YES_FIXED") this.issue.citizenVotesYes = (this.issue.citizenVotesYes || 0) + 1;
    else this.issue.citizenVotesNo = (this.issue.citizenVotesNo || 0) + 1;
    return {
      yesVotes: this.issue.citizenVotesYes || 0,
      noVotes: this.issue.citizenVotesNo || 0,
      receiptHash,
    };
  }

  async finalizeVoteOutcome(params: {
    semanticId: string;
    newStatus: "CLOSED" | "REOPENED";
    autoVerified: boolean;
    nextDeadlineEpoch?: number;
  }) {
    this.finalized = params;
    this.issue.status = params.newStatus;
  }

  async signProcessedMediaKey(key?: string) {
    return key ? `https://signed.example.com/${key}` : "";
  }

  async publishVoteConcludedEvent(payload: Record<string, unknown>) {
    this.events.push(payload);
  }
}

test("Enforces CITIZEN-only voting (403) and blocks duplicate votes (409)", async () => {
  const repo = new MockVotingRepo();
  const svc = new VotingServiceImpl(repo);
  const { httpHandler } = createVotingHandlers(svc);

  const officerRes = (await httpHandler({
    rawPath: "/v1/voting/MUM-KW-RD-2026-0042/vote",
    headers: {},
    body: JSON.stringify({ vote: "YES_FIXED" }),
    requestContext: {
      http: { method: "POST" },
      authorizer: {
        lambda: { userId: "off_1", role: "DEPT_HEAD", deptCode: "RD", officeId: "ALL_OFFICES", districtCode: "MUM" },
      },
    },
  } as any)) as any;
  assert.equal(officerRes.statusCode, 403);
  assert.equal(JSON.parse(officerRes.body).error.errorCode, "CITIZEN_ROLE_REQUIRED");

  const okRes = (await httpHandler({
    rawPath: "/v1/voting/MUM-KW-RD-2026-0042/vote",
    headers: {},
    body: JSON.stringify({ vote: "YES_FIXED" }),
    requestContext: {
      http: { method: "POST" },
      authorizer: {
        lambda: { userId: "cit_1", role: "CITIZEN", deptCode: "NONE", officeId: "NONE", districtCode: "ALL" },
      },
    },
  } as any)) as any;
  assert.equal(okRes.statusCode, 200);
  const okBody = JSON.parse(okRes.body);
  assert.equal(okBody.data.currentTally.yesVotes, 1);
  assert.equal(okBody.data.currentTally.approvalRate, 100);

  const dupRes = (await httpHandler({
    rawPath: "/v1/voting/MUM-KW-RD-2026-0042/vote",
    headers: {},
    body: JSON.stringify({ vote: "STILL_BROKEN" }),
    requestContext: {
      http: { method: "POST" },
      authorizer: {
        lambda: { userId: "cit_1", role: "CITIZEN", deptCode: "NONE", officeId: "NONE", districtCode: "ALL" },
      },
    },
  } as any)) as any;
  assert.equal(dupRes.statusCode, 409);
  assert.equal(JSON.parse(dupRes.body).error.errorCode, "DUPLICATE_VOTE_BLOCKED");
});

test("GET /ballot returns signed Before/After visuals and viewer vote state", async () => {
  const repo = new MockVotingRepo();
  const svc = new VotingServiceImpl(repo);
  const { httpHandler } = createVotingHandlers(svc);

  await svc.castVote(
    "MUM-KW-RD-2026-0042",
    { vote: "YES_FIXED" },
    { userId: "cit_2", role: "CITIZEN", deptCode: "NONE", officeId: "NONE", districtCode: "ALL" }
  );

  // Encode a dummy unsigned JWT header.payload.sig carrying sub=cit_2 to test optional viewer decoding
  const fakePayload = Buffer.from(JSON.stringify({ sub: "cit_2" })).toString("base64url");
  const ballotRes = (await httpHandler({
    rawPath: "/v1/voting/MUM-KW-RD-2026-0042/ballot",
    headers: { authorization: `Bearer eyJ. ${fakePayload}.sig`.replace(" ", "") },
    requestContext: { http: { method: "GET" } },
  } as any)) as any;

  assert.equal(ballotRes.statusCode, 200);
  const parsed = JSON.parse(ballotRes.body);
  assert.equal(parsed.data.beforeVisual.url, "https://signed.example.com/images/before.webp");
  assert.equal(parsed.data.afterVisual.url, "https://signed.example.com/images/after.webp");
  assert.equal(parsed.data.hasCurrentUserVoted, true);
  assert.equal(parsed.data.userVoteChoice, "YES_FIXED");
  assert.equal(parsed.data.tally.totalVotes, 1);
});

test("Evaluates 0-vote auto-verify CLOSED, >30% CLOSED, and <=30% REOPENED", async () => {
  const repo = new MockVotingRepo();
  const svc = new VotingServiceImpl(repo);

  // 1. 0 votes -> CLOSED (autoVerified)
  let outcome = await svc.evaluateVotingOutcome("MUM-KW-RD-2026-0042");
  assert.equal(outcome.outcome, "CLOSED");
  assert.equal(outcome.autoVerified, true);
  assert.equal(repo.finalized?.newStatus, "CLOSED");

  // 2. Approval > 30% (2 Yes, 1 No = 66.7%) -> CLOSED
  repo.issue.status = "PENDING_CITIZEN_VOTE";
  repo.issue.citizenVotesYes = 2;
  repo.issue.citizenVotesNo = 1;
  outcome = await svc.evaluateVotingOutcome("MUM-KW-RD-2026-0042");
  assert.equal(outcome.outcome, "CLOSED");
  assert.equal(outcome.autoVerified, false);
  assert.equal(outcome.approvalRate, 66.7);

  // 3. <= 30% approval (1 Yes, 3 No = 25%) -> REOPENED with newDeadlineEpoch & event
  repo.issue.status = "PENDING_CITIZEN_VOTE";
  repo.issue.citizenVotesYes = 1;
  repo.issue.citizenVotesNo = 3;
  outcome = await svc.evaluateVotingOutcome("MUM-KW-RD-2026-0042");
  assert.equal(outcome.outcome, "REOPENED");
  assert.ok(outcome.newDeadlineEpoch && outcome.newDeadlineEpoch > Math.floor(Date.now() / 1000));
  assert.equal(repo.events[repo.events.length - 1].outcome, "REOPENED");
});
