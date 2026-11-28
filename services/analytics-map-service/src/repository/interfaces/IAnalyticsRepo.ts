import { IssuePinEntity } from "../../entity/IssuePinEntity";

export interface IAnalyticsRepo {
  findIssuesInBoundingBox(
    minLat: number,
    maxLat: number,
    minLng: number,
    maxLng: number,
    categoryFilter?: string
  ): Promise<IssuePinEntity[]>;

  findAllIssuesForScoreboard(districtCode?: string): Promise<IssuePinEntity[]>;

  signThumbnailKey(key?: string, existingUrl?: string): Promise<string>;
}
