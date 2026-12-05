import api from "./api";

export interface AuthUser {
  id: number;
  githubUsername: string;
  avatarUrl: string | null;
  email: string | null;
}

interface ApiEnvelope<T> {
  ResultCode: number;
  ReturnMessage: string;
  Responsedata: T;
}

function unwrap<T>(envelope: ApiEnvelope<T>): T {
  if (envelope.ResultCode >= 400) {
    throw new Error(envelope.ReturnMessage || "The request could not be completed.");
  }
  return envelope.Responsedata;
}

export function getGitHubLoginUrl() {
  const base = import.meta.env.VITE_API_URL || "/api";
  return `${base}/auth/github`;
}

export async function fetchCurrentUser() {
  const response = await api.get<ApiEnvelope<AuthUser>>("/auth/me");
  return unwrap(response.data);
}

export async function logout() {
  const response = await api.post<ApiEnvelope<null>>("/auth/logout");
  unwrap(response.data);
}