/**
 * Domain exception carrying JanSetu standardized ErrorCodeEnum and HTTP status.
 */
export class VotingException extends Error {
  constructor(
    public readonly errorCode: string,
    message: string,
    public readonly statusCode: number = 400
  ) {
    super(message);
    this.name = "VotingException";
  }
}
