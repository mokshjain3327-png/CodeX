import { AUTH_CONFIG, ENV_CONFIG } from "@/config/appConfig";

export interface OfficerSession {
  id: string;
  name: string;
  initials: string;
  role: string;
  email?: string;
  district?: string;
  isDemoIdentity: false;
}

export type AuthErrorCode =
  | "AUTH_UNAVAILABLE"
  | "INVALID_CREDENTIALS"
  | "INVALID_RESPONSE"
  | "NETWORK";

export class AuthServiceError extends Error {
  readonly code: AuthErrorCode;

  constructor(message: string, code: AuthErrorCode) {
    super(message);
    this.name = "AuthServiceError";
    this.code = code;
  }
}

export interface LogoutResult {
  backendLogoutConfirmed: boolean;
}

function resolveEndpoint(endpoint: string): string {
  if (/^https?:\/\//i.test(endpoint)) return endpoint;
  return `${ENV_CONFIG.apiBaseUrl}${endpoint}`;
}

function parseOfficer(raw: unknown): OfficerSession {
  if (!raw || typeof raw !== "object") {
    throw new AuthServiceError(
      "The authentication service returned an invalid session response.",
      "INVALID_RESPONSE",
    );
  }

  const payload = raw as Record<string, unknown>;
  const officerRaw =
    payload.officer && typeof payload.officer === "object"
      ? (payload.officer as Record<string, unknown>)
      : payload;

  const id = officerRaw.id ?? officerRaw.officerId;
  const name = officerRaw.name ?? officerRaw.fullName;
  const role = officerRaw.role ?? officerRaw.designation;
  if (
    typeof id !== "string" ||
    typeof name !== "string" ||
    typeof role !== "string"
  ) {
    throw new AuthServiceError(
      "The authentication service response did not include a valid officer session.",
      "INVALID_RESPONSE",
    );
  }

  const initials =
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "O";

  return {
    id,
    name,
    initials,
    role,
    email: typeof officerRaw.email === "string" ? officerRaw.email : undefined,
    district:
      typeof officerRaw.district === "string" ? officerRaw.district : undefined,
    isDemoIdentity: false,
  };
}

async function readJson(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    throw new AuthServiceError(
      "The authentication service returned malformed JSON.",
      "INVALID_RESPONSE",
    );
  }
}

export const authService = {
  async login(
    identifier: string,
    password: string,
    rememberMe: boolean,
  ): Promise<OfficerSession> {
    if (!AUTH_CONFIG.loginEndpoint) {
      throw new AuthServiceError(
        "Officer authentication is not configured. The backend authentication endpoint is unavailable.",
        "AUTH_UNAVAILABLE",
      );
    }

    try {
      const response = await fetch(resolveEndpoint(AUTH_CONFIG.loginEndpoint), {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password, rememberMe }),
      });
      const raw = await readJson(response);

      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          throw new AuthServiceError(
            "The officer ID/email or password is incorrect.",
            "INVALID_CREDENTIALS",
          );
        }
        throw new AuthServiceError(
          "The authentication service is unavailable. Please try again later.",
          "AUTH_UNAVAILABLE",
        );
      }

      return parseOfficer(raw);
    } catch (error) {
      if (error instanceof AuthServiceError) throw error;
      throw new AuthServiceError(
        "Unable to reach the authentication service.",
        "NETWORK",
      );
    }
  },

  async restoreSession(): Promise<OfficerSession | null> {
    if (!AUTH_CONFIG.sessionEndpoint) return null;

    try {
      const response = await fetch(resolveEndpoint(AUTH_CONFIG.sessionEndpoint), {
        method: "GET",
        credentials: "include",
        headers: { Accept: "application/json" },
      });
      if (response.status === 401 || response.status === 403) return null;
      if (!response.ok) {
        throw new AuthServiceError(
          "The backend session service is unavailable.",
          "AUTH_UNAVAILABLE",
        );
      }
      return parseOfficer(await readJson(response));
    } catch (error) {
      if (error instanceof AuthServiceError) throw error;
      throw new AuthServiceError(
        "Unable to verify the current officer session.",
        "NETWORK",
      );
    }
  },

  async logout(): Promise<LogoutResult> {
    if (!AUTH_CONFIG.logoutEndpoint) {
      return { backendLogoutConfirmed: false };
    }

    try {
      const response = await fetch(resolveEndpoint(AUTH_CONFIG.logoutEndpoint), {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
      });
      return { backendLogoutConfirmed: response.ok };
    } catch {
      return { backendLogoutConfirmed: false };
    }
  },
};
