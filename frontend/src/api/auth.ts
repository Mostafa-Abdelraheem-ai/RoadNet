import { apiFetch } from "./client";
import { User } from "../types/api";

export interface TokenPair {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

export function register(payload: { full_name: string; email: string; phone?: string; password: string }) {
  return apiFetch<TokenPair>("/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
    skipAuth: true
  });
}

export function login(payload: { email: string; password: string }) {
  return apiFetch<TokenPair>("/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
    skipAuth: true
  });
}

export function fetchCurrentUser() {
  return apiFetch<User>("/auth/me");
}

export function updateCurrentUser(payload: { full_name?: string; phone?: string }) {
  return apiFetch<User>("/auth/me", {
    method: "PATCH",
    body: JSON.stringify(payload)
  });
}

