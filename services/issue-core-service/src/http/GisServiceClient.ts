import { InvokeCommand, LambdaClient } from "@aws-sdk/client-lambda";
import { DepartmentCode, JurisdictionResult } from "../contracts/types";
import { IssueException } from "../exception/IssueException";

export class GisServiceClient {
  private readonly lambda = new LambdaClient({});
  private readonly functionName = process.env.GIS_FUNCTION_NAME || "jansetu-gis-dev";
  private readonly localUrl = process.env.GIS_LOCAL_URL;

  async resolveCoordinates(
    params: {
      latitude: number;
      longitude: number;
      departmentCode: DepartmentCode;
      aiAssetHint?: string;
    },
    correlationId: string
  ): Promise<JurisdictionResult> {
    if (this.localUrl) {
      const resp = await fetch(`${this.localUrl}/v1/gis/resolve-jurisdiction`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Correlation-ID": correlationId },
        body: JSON.stringify(params),
      });
      const json = (await resp.json()) as {
        success: boolean;
        message: string;
        data: JurisdictionResult;
      };
      if (!json.success) {
        throw new IssueException("GIS_RESOLUTION_ERROR", json.message || "GIS failed.", 500);
      }
      return json.data;
    }

    const apiGwEvent = {
      version: "2.0",
      routeKey: "POST /v1/gis/resolve-jurisdiction",
      rawPath: "/v1/gis/resolve-jurisdiction",
      headers: { "content-type": "application/json", "x-correlation-id": correlationId },
      requestContext: { http: { method: "POST", path: "/v1/gis/resolve-jurisdiction" } },
      body: JSON.stringify(params),
      isBase64Encoded: false,
    };

    const invokeResp = await this.lambda.send(
      new InvokeCommand({
        FunctionName: this.functionName,
        Payload: Buffer.from(JSON.stringify(apiGwEvent)),
      })
    );

    const parsedLambda = JSON.parse(Buffer.from(invokeResp.Payload || []).toString("utf8"));
    const body = typeof parsedLambda.body === "string" ? JSON.parse(parsedLambda.body) : parsedLambda;
    if (!body.success) {
      throw new IssueException("GIS_RESOLUTION_ERROR", body.message || "GIS failed.", 500);
    }
    return body.data as JurisdictionResult;
  }
}
