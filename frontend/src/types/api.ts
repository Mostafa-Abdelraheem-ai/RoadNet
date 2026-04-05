export type ReportCategory =
  | "accident"
  | "police"
  | "enforcement_zone"
  | "roadwork"
  | "traffic"
  | "hazard"
  | "blocked_road"
  | "bad_road";

export type ReportStatus = "active" | "expired" | "flagged" | "removed";
export type VoteType = "confirm" | "deny" | "upvote" | "downvote";
export type RoutePreference = "fastest" | "safest" | "balanced";
export type NotificationType = "nearby_report" | "report_status" | "admin_message";

export interface User {
  id: number;
  full_name: string;
  email: string;
  phone?: string | null;
  reputation_score: number;
  is_active: boolean;
  is_admin: boolean;
}

export interface Comment {
  id: number;
  report_id: number;
  content: string;
  created_at: string;
  user: User;
}

export interface Report {
  id: number;
  category: ReportCategory;
  title: string;
  description?: string | null;
  latitude: number;
  longitude: number;
  status: ReportStatus;
  confidence_score: number;
  severity: number;
  source_type: string;
  expires_at: string;
  created_at: string;
  updated_at: string;
  user: User;
}

export interface ReportDetail extends Report {
  comments: Comment[];
  confirm_count: number;
  deny_count: number;
  upvote_count: number;
  downvote_count: number;
}

export interface EnforcementZone {
  id: number;
  label: string;
  center_latitude: number;
  center_longitude: number;
  radius_meters: number;
  confidence_score: number;
  source: string;
  last_verified_at?: string | null;
}

export interface Notification {
  id: number;
  title: string;
  body: string;
  type: NotificationType;
  is_read: boolean;
  created_at: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
}

export interface RouteSummary {
  provider: string;
  eta_minutes: number;
  distance_km: number;
  geometry: number[][];
  hazard_counts: Record<string, number>;
  enforcement_zone_warnings: number;
  safety_score: number;
}

export interface RouteRecommendation {
  recommended_route: RouteSummary;
  alternative_routes: RouteSummary[];
}

export interface AnalyticsOverview {
  total_reports: number;
  active_reports: number;
  flagged_reports: number;
  average_confidence: number;
  total_users: number;
  top_contributors: { name: string; reputation_score: number; email: string }[];
  category_distribution: Record<string, number>;
}

export interface Hotspot {
  latitude: number;
  longitude: number;
  incident_count: number;
  dominant_category: string;
}

export interface RealtimeMessage {
  type:
    | "report.created"
    | "report.updated"
    | "report.expired"
    | "report.confidence_changed"
    | "notification.created";
  payload: unknown;
}

