export function getCorrelationId(headers?: Record<string, string | undefined>): string {
  return (
    headers?.["x-correlation-id"] ||
    headers?.["X-Correlation-ID"] ||
    `corr-${globalThis.crypto.randomUUID()}`
  );
}

export function logStructured(params: {
  correlationId: string;
  service: string;
  route: string;
  status: number;
  latencyMs: number;
  semanticIssueId?: string;
  extra?: Record<string, unknown>;
}): void {
  console.log(
    JSON.stringify({
      ...params,
      ts: new Date().toISOString(),
    })
  );
}
