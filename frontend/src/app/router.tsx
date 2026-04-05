import { createBrowserRouter, Navigate, Outlet } from "react-router-dom";
import { AppShell } from "../components/AppShell";
import { useAuthStore } from "../features/auth/store";
import { AdminPage } from "../pages/AdminPage";
import { AuthPage } from "../pages/AuthPage";
import { DashboardPage } from "../pages/DashboardPage";
import { LandingPage } from "../pages/LandingPage";
import { NotificationsPage } from "../pages/NotificationsPage";
import { ProfilePage } from "../pages/ProfilePage";
import { ReportDetailsPage } from "../pages/ReportDetailsPage";

function ProtectedRoute() {
  const token = useAuthStore((state) => state.accessToken);
  return token ? <Outlet /> : <Navigate to="/auth" replace />;
}

function AdminRoute() {
  const profile = useAuthStore((state) => state.user);
  if (!profile) {
    return <Outlet />;
  }
  return profile.is_admin ? <Outlet /> : <Navigate to="/app" replace />;
}

export const router = createBrowserRouter([
  { path: "/", element: <LandingPage /> },
  { path: "/auth", element: <AuthPage /> },
  {
    path: "/app",
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppShell />,
        children: [
          { index: true, element: <DashboardPage /> },
          { path: "reports/:reportId", element: <ReportDetailsPage /> },
          { path: "profile", element: <ProfilePage /> },
          { path: "notifications", element: <NotificationsPage /> },
          {
            element: <AdminRoute />,
            children: [{ path: "admin", element: <AdminPage /> }]
          }
        ]
      }
    ]
  }
]);
