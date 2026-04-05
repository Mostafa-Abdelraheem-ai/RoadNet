import { apiFetch } from "./client";
import {
  AnalyticsOverview,
  Comment,
  EnforcementZone,
  Hotspot,
  Notification,
  PaginatedResponse,
  Report,
  ReportDetail,
  RouteRecommendation,
  RoutePreference,
  VoteType
} from "../types/api";

export function fetchReports() {
  return apiFetch<PaginatedResponse<Report>>("/reports");
}

export function fetchNearbyReports(lat: number, lng: number, radius = 3000) {
  return apiFetch<PaginatedResponse<Report>>(`/reports/nearby?lat=${lat}&lng=${lng}&radius=${radius}`);
}

export function fetchNearbyEnforcementZones(lat: number, lng: number, radius = 3000) {
  return apiFetch<PaginatedResponse<EnforcementZone>>(`/enforcement-zones/nearby?lat=${lat}&lng=${lng}&radius=${radius}`);
}

export function createReport(payload: {
  category: string;
  title: string;
  description?: string;
  latitude: number;
  longitude: number;
  severity: number;
}) {
  return apiFetch<Report>("/reports", {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

export function fetchReport(reportId: string) {
  return apiFetch<ReportDetail>(`/reports/${reportId}`);
}

export function voteReport(reportId: number, voteType: VoteType) {
  return apiFetch<ReportDetail>(`/reports/${reportId}/vote`, {
    method: "POST",
    body: JSON.stringify({ vote_type: voteType })
  });
}

export function addComment(reportId: number, content: string) {
  return apiFetch<Comment>(`/reports/${reportId}/comments`, {
    method: "POST",
    body: JSON.stringify({ content })
  });
}

export function fetchNotifications() {
  return apiFetch<PaginatedResponse<Notification>>("/notifications");
}

export function recommendRoute(payload: {
  origin: { lat: number; lng: number };
  destination: { lat: number; lng: number };
  preference: RoutePreference;
}) {
  return apiFetch<RouteRecommendation>("/routes/recommend", {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

export function fetchAdminReports() {
  return apiFetch<PaginatedResponse<Report>>("/admin/reports");
}

export function moderateReport(reportId: number, status: string, reason?: string) {
  return apiFetch<Report>(`/admin/reports/${reportId}/moderate`, {
    method: "PATCH",
    body: JSON.stringify({ status, reason })
  });
}

export function fetchAnalyticsOverview() {
  return apiFetch<AnalyticsOverview>("/admin/analytics/overview");
}

export function fetchHotspots() {
  return apiFetch<Hotspot[]>("/admin/analytics/hotspots");
}

