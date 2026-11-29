import { useCallback, useEffect, useState } from "react";
import type { AuthTokenResponse, AuthUser } from "../types/api";

const TOKEN_KEY = "jansetu_access_token";
const USER_KEY = "jansetu_user_session";
const AUTH_EVENT = "jansetu-auth-changed";

function loadStoredUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthUser;
    if (parsed.phoneMasked === "+91•••2345") {
      parsed.phoneMasked = "User";
    }
    return parsed;
  } catch {
    return null;
  }
}

export function useAuth() {
  const [user, setUser] = useState<AuthUser | null>(() => loadStoredUser());

  useEffect(() => {
    const sync = () => setUser(loadStoredUser());
    window.addEventListener("storage", sync);
    window.addEventListener(AUTH_EVENT, sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener(AUTH_EVENT, sync);
    };
  }, []);

  const setSession = useCallback(
    (payload: AuthTokenResponse, phoneMasked?: string) => {
      // Send Cognito idToken (contains custom:role/deptCode/officeId for iam-service JwtAuthorizer)
      localStorage.setItem(TOKEN_KEY, payload.idToken || payload.accessToken);
      let nextUser: AuthUser;
      if (payload.officer) {
        nextUser = {
          userId: payload.officer.officerId,
          officerId: payload.officer.officerId,
          name: payload.officer.name,
          designation: payload.officer.designation,
          role: payload.officer.role,
          departmentCode: payload.officer.departmentCode,
          officeId: payload.officer.officeId,
          jurisdictionType: payload.officer.jurisdictionType,
          districtCode: payload.officer.districtCode,
        };
      } else if (payload.user) {
        nextUser = {
          userId: payload.user.userId,
          role: "CITIZEN",
          reputationScore: payload.user.reputationScore,
          phoneMasked: phoneMasked || "Verified Citizen",
        };
      } else {
        throw new Error("Invalid authentication response payload.");
      }
      localStorage.setItem(USER_KEY, JSON.stringify(nextUser));
      setUser(nextUser);
      window.dispatchEvent(new Event(AUTH_EVENT));
      return nextUser;
    },
    []
  );

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setUser(null);
    window.dispatchEvent(new Event(AUTH_EVENT));
  }, []);

  const isAuthenticated = Boolean(user);
  const isCitizen = user?.role === "CITIZEN";
  const isAdmin = user?.role === "ADMIN";
  const isOfficer =
    user?.role === "DEPT_HEAD" ||
    user?.role === "OFFICE_HEAD" ||
    user?.role === "FIELD_JE";

  return {
    user,
    isAuthenticated,
    isCitizen,
    isOfficer,
    isAdmin,
    setSession,
    logout,
  };
}
