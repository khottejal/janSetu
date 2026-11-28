/**
 * Authenticated caller claims populated by the API Gateway Lambda authorizer.
 * Defined locally because shared/contracts/types.ts is not yet present in the repository.
 */
export interface UserClaimsDto {
  userId?: string;
  sub?: string;
  role?: string;
  deptCode?: string;
  officeId?: string;
  districtCode?: string;
}
