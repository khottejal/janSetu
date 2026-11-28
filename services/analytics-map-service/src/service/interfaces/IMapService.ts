import { GeoJsonMapRes } from "../../pojo/res/GeoJsonMapRes";
import { ScoreboardRes } from "../../pojo/res/ScoreboardRes";

export interface IMapService {
  getActiveMapPins(
    bbox: [number, number, number, number], // [minLng, minLat, maxLng, maxLat]
    zoom: number,
    categoryFilter?: string
  ): Promise<GeoJsonMapRes>;

  getPublicScoreboard(districtCode?: string): Promise<ScoreboardRes>;
}
