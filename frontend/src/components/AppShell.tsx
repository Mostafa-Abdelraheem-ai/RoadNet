import { NavLink, Outlet } from "react-router-dom";
import { AppLogo } from "./AppLogo";
import { useSession } from "../hooks/useSession";
import { useAuthStore } from "../features/auth/store";
import { cn } from "../lib/utils";

const links = [
  { to: "/app", label: "Live Map" },
  { to: "/app/notifications", label: "Notifications" },
  { to: "/app/profile", label: "Profile" },
  { to: "/app/admin", label: "Admin" }
];

export function AppShell() {
  useSession();
  const logout = useAuthStore((state) => state.logout);
  const user = useAuthStore((state) => state.user);

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <header className="sticky top-0 z-30 border-b border-white/10 bg-slate-950/85 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4">
          <div className="flex items-center gap-4">
            <AppLogo imageClassName="w-36 sm:w-40" />
            <div className="hidden lg:block">
              <p className="text-sm font-semibold text-white">Driver safety network</p>
              <p className="text-xs uppercase tracking-[0.28em] text-brand-300">Live incidents, route-aware alerts, trusted confirmations</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden rounded-full border border-white/10 px-3 py-1 text-xs text-white/70 md:block">
              {user?.full_name ?? "Driver"}
            </span>
            <button className="text-sm text-white/70 transition hover:text-white" onClick={logout}>
              Logout
            </button>
          </div>
        </div>
        <nav className="mx-auto flex max-w-7xl gap-2 px-4 pb-4">
          {links
            .filter((link) => (link.to.includes("admin") ? user?.is_admin : true))
            .map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === "/app"}
                className={({ isActive }) =>
                  cn(
                    "rounded-full px-4 py-2 text-sm transition",
                    isActive ? "bg-brand-500 text-slate-950" : "bg-white/5 text-white/70 hover:bg-white/10"
                  )
                }
              >
                {link.label}
              </NavLink>
            ))}
        </nav>
      </header>
      <main className="mx-auto max-w-7xl p-4">
        <Outlet />
      </main>
    </div>
  );
}
