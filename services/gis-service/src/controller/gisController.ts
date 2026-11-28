import { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from "aws-lambda";
import { errEnvelope, lambdaJsonResponse, okEnvelope } from "../contracts/envelope";
import { ErrorCodeEnum } from "../contracts/errorCodes";
import { getCorrelationId, logStructured } from "../contracts/logger";
import { GisResolveReq } from "../pojo/req/GisResolveReq";
import { GeoJsonSpatialRepoImpl } from "../repository/impl/GeoJsonSpatialRepoImpl";
import { TurfGisServiceImpl } from "../service/impl/TurfGisServiceImpl";
import { IGisService } from "../service/interfaces/IGisService";

const gisService: IGisService = new TurfGisServiceImpl(new GeoJsonSpatialRepoImpl());

export const handler = async (
  event: APIGatewayProxyEventV2 | GisResolveReq
): Promise<APIGatewayProxyResultV2> => {
  const startedAt = Date.now();
  const isHttpEvent = "headers" in event || "rawPath" in event;
  const httpEvent = isHttpEvent ? (event as APIGatewayProxyEventV2) : null;
  const correlationId = getCorrelationId(httpEvent?.headers);
  const path = httpEvent?.rawPath || "/v1/gis/resolve-jurisdiction";

  try {
    const req: GisResolveReq = httpEvent
      ? JSON.parse(httpEvent.body || "{}")
      : (event as GisResolveReq);

    if (typeof req.latitude !== "number" || typeof req.longitude !== "number") {
      return lambdaJsonResponse(
        errEnvelope(
          ErrorCodeEnum.VALIDATION_ERROR,
          "Valid numeric latitude and longitude are required.",
          "Missing coordinates.",
          path,
          correlationId,
          400
        )
      );
    }

    const result = await gisService.resolveCoordinates(
      req.latitude,
      req.longitude,
      req.departmentCode || "RD",
      req.aiAssetHint
    );

    logStructured({
      correlationId,
      service: "gis-service",
      route: path,
      status: 200,
      latencyMs: Date.now() - startedAt,
      extra: { territoryMatched: result.territoryMatched, geohash5: result.geohash5 },
    });

    return lambdaJsonResponse(okEnvelope(result, "Jurisdiction resolved.", path, correlationId, 200));
  } catch (err) {
    const details = err instanceof Error ? err.message : "Unknown GIS error";
    return lambdaJsonResponse(
      errEnvelope(ErrorCodeEnum.INTERNAL_ERROR, "Spatial resolution failed.", details, path, correlationId, 500)
    );
  }
};
