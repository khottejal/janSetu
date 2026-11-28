import { MediaPresignDto, MediaStatusDto, PresignedUploadResDto } from "../../dto/MediaPresignDto";

export interface MediaRequester {
  userId: string;
  role?: string;
}

export interface IMediaPresignService {
  generateUploadUrl(req: MediaPresignDto, userId: string): Promise<PresignedUploadResDto>;
  getMediaStatus(trackingId: string, requester: MediaRequester): Promise<MediaStatusDto>;
}
