/**
 * Domain exception for Media Presigner validation, authorization, and lookup errors.
 */
export class MediaException extends Error {
  constructor(
    public readonly errorCode: string,
    message: string,
    public readonly statusCode: number = 400
  ) {
    super(message);
    this.name = "MediaException";
  }
}
