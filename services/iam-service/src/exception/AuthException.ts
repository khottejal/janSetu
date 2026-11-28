export class AuthException extends Error {
  constructor(
    public readonly errorCode: string,
    message: string,
    public readonly statusCode: number = 401
  ) {
    super(message);
    this.name = "AuthException";
  }
}
