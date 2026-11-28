import { MediaMetaEntity } from "../../entity/MediaMetaEntity";

export interface IMediaTrackingRepo {
  createPendingMedia(entity: MediaMetaEntity): Promise<void>;
  findByTrackingId(trackingId: string): Promise<MediaMetaEntity | null>;
}
