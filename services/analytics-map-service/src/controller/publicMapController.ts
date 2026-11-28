import { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from "aws-lambda";
import { errEnvelope, lambdaJsonResponse, okEnvelope } from "../contracts/envelope";
import { ErrorCodeEnum } from "../contracts/errorCodes";
import { getCorrelationId, logStructured } from "../contracts/logger";
import { DynamoAnalyticsRepoImpl } from "../repository/impl/DynamoAnalyticsRepoImpl";
import { SuperclusterMapServiceImpl } from "../service/impl/SuperclusterMapServiceImpl";
import { IMapService } from "../service/interfaces/IMapService";

export function createPublicMapHandler(mapService: IMapService) {
  return async (event: APIGatewayProxyEventV2): Promise<APIGatewayProxyResultV2> => {
    const startedAt = Date.now();
    const correlationId = getCorrelationId(event.headers);
    const path = event.rawPath || "/v1/public/map/pins";
    const qs = event.queryStringParameters || {};

    try {
      if (path.endsWith("/scoreboard")) {
        const scoreboard = await mapService.getPublicScoreboard(qs.districtCode);
        logStructured({
          correlationId,
          service: "analytics-map-service",
          route: path,
          status: 200,
          latencyMs: Date.now() - startedAt,
        });
        return lambdaJsonResponse(
          okEnvelope(scoreboard, "Public accountability scoreboard fetched.", path, correlationId, 200),
          { "Cache-Control": "public, max-age=30" }
        );
      }

      // Default: GET /v1/public/map/pins
      const minLat = Number(qs.minLat ?? 17.5);
      const maxLat = Number(qs.maxLat ?? 19.6);
      const minLng = Number(qs.minLng ?? 72.5);
      const maxLng = Number(qs.maxLng ?? 74.8);
      const zoom = Number(qs.zoom ?? 14);
      const category = qs.category && qs.category !== "ALL" ? qs.category.toUpperCase() : undefined;

      if ([minLat, maxLat, minLng, maxLng, zoom].some((n) => Number.isNaN(n))) {
        return lambdaJsonResponse(
          errEnvelope(
            ErrorCodeEnum.VALIDATION_ERROR,
            "Invalid bounding box or zoom parameters.",
            "minLat, maxLat, minLng, maxLng, and zoom must be valid numbers.",
            path,
            correlationId,
            400
          )
        );
      }

      const geojson = await mapService.getActiveMapPins(
        [minLng, minLat, maxLng, maxLat],
        zoom,
        category
      );

      logStructured({
        correlationId,
        service: "analytics-map-service",
        route: path,
        status: 200,
        latencyMs: Date.now() - startedAt,
        extra: { featureCount: geojson.totalFeatures },
      });

      return lambdaJsonResponse(
        okEnvelope(geojson, "Active map pins clustered successfully.", path, correlationId, 200),
        { "Cache-Control": "public, max-age=15" }
      );
    } catch (err) {
      const details = err instanceof Error ? err.message : "Unknown analytics error";
      logStructured({
        correlationId,
        service: "analytics-map-service",
        route: path,
        status: 500,
        latencyMs: Date.now() - startedAt,
        extra: { error: details },
      });
      return lambdaJsonResponse(
        errEnvelope(
          ErrorCodeEnum.INTERNAL_ERROR,
          "Unable to fetch public map data.",
          details,
          path,
          correlationId,
          500
        )
      );
    }
  };
}

const defaultService = new SuperclusterMapServiceImpl(new DynamoAnalyticsRepoImpl());
export const handler = createPublicMapHandler(defaultService);
