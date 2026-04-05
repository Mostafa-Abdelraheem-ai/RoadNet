export const env = {
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL ?? "http://localhost/api/v1",
  wsBaseUrl: import.meta.env.VITE_WS_BASE_URL ?? "ws://localhost/ws/reports/live",
  mapboxToken: import.meta.env.VITE_MAPBOX_TOKEN ?? ""
};

