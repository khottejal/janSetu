export class IssueException extends Error {
  constructor(
    public readonly errorCode: string,
    message: string,
    public readonly statusCode: number = 400,
    public readonly data: unknown = null
  ) {
    super(message);
    this.name = "IssueException";
  }
}
