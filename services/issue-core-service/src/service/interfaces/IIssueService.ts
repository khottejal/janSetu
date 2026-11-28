import { IssueCreateDto, IssueDto, PreviewRoutingDto, RoutingPreviewResDto } from "../../dto/IssueDto";

export interface IIssueService {
  previewRouting(dto: PreviewRoutingDto, correlationId: string): Promise<RoutingPreviewResDto>;
  reportIssue(dto: IssueCreateDto, userId: string, correlationId: string): Promise<IssueDto>;
  getIssueBySemanticId(semanticIssueId: string): Promise<IssueDto>;
  addSupport(
    semanticIssueId: string,
    userId: string
  ): Promise<{ semanticIssueId: string; updatedSupportCount: number; isPriorityBumped: boolean }>;
  addEvidence(
    semanticIssueId: string,
    mediaTrackingId: string,
    caption: string,
    userId: string
  ): Promise<{ semanticIssueId: string; evidenceCount: number }>;
}
