import { UserClaimsDto } from "../../dto/UserClaimsDto";

// HTTP API v2 Simple Response Authorizer payload
export interface AuthorizerSimpleRes {
  isAuthorized: boolean;
  context?: UserClaimsDto & Record<string, string>;
}
