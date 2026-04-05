import { useQuery } from "@tanstack/react-query";
import { fetchNotifications } from "../api/reports";
import { Card } from "../components/ui";
import { formatRelativeTime } from "../lib/utils";

export function NotificationsPage() {
  const query = useQuery({
    queryKey: ["notifications"],
    queryFn: fetchNotifications
  });

  return (
    <div className="space-y-4">
      <div>
        <p className="text-xs uppercase tracking-[0.3em] text-brand-300">Notifications</p>
        <h1 className="text-3xl font-semibold">Location-based alerts and updates</h1>
      </div>
      <div className="grid gap-3">
        {query.data?.items.map((notification) => (
          <Card key={notification.id} className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="font-semibold">{notification.title}</p>
              <span className="text-xs text-white/50">{formatRelativeTime(notification.created_at)}</span>
            </div>
            <p className="text-sm text-white/70">{notification.body}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}

