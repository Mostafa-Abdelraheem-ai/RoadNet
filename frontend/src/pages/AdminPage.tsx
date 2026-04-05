import { useMutation, useQuery } from "@tanstack/react-query";
import { fetchAdminReports, fetchAnalyticsOverview, fetchHotspots, moderateReport } from "../api/reports";
import { Button, Card } from "../components/ui";
import { queryClient } from "../lib/queryClient";

export function AdminPage() {
  const reportsQuery = useQuery({ queryKey: ["admin-reports"], queryFn: fetchAdminReports });
  const analyticsQuery = useQuery({ queryKey: ["analytics-overview"], queryFn: fetchAnalyticsOverview });
  const hotspotsQuery = useQuery({ queryKey: ["analytics-hotspots"], queryFn: fetchHotspots });

  const moderateMutation = useMutation({
    mutationFn: ({ reportId, status }: { reportId: number; status: string }) => moderateReport(reportId, status),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["admin-reports"] }),
        queryClient.invalidateQueries({ queryKey: ["analytics-overview"] })
      ]);
    }
  });

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.3em] text-brand-300">Admin dashboard</p>
        <h1 className="text-3xl font-semibold">Moderation and hotspot analytics</h1>
      </div>

      <div className="grid gap-4 lg:grid-cols-4">
        <Card><p className="text-sm text-white/60">Total reports</p><p className="text-3xl font-semibold">{analyticsQuery.data?.total_reports ?? 0}</p></Card>
        <Card><p className="text-sm text-white/60">Active reports</p><p className="text-3xl font-semibold">{analyticsQuery.data?.active_reports ?? 0}</p></Card>
        <Card><p className="text-sm text-white/60">Flagged reports</p><p className="text-3xl font-semibold">{analyticsQuery.data?.flagged_reports ?? 0}</p></Card>
        <Card><p className="text-sm text-white/60">Average confidence</p><p className="text-3xl font-semibold">{analyticsQuery.data?.average_confidence ?? 0}</p></Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <Card className="space-y-4">
          <h2 className="text-xl font-semibold">Moderation queue</h2>
          <div className="grid gap-3">
            {reportsQuery.data?.items.map((report) => (
              <div key={report.id} className="rounded-2xl bg-white/5 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold">{report.title}</p>
                    <p className="text-xs text-white/60">{report.category.replace(/_/g, " ")} | {report.status}</p>
                  </div>
                  <div className="flex gap-2">
                    <Button className="bg-amber-400" onClick={() => moderateMutation.mutate({ reportId: report.id, status: "flagged" })}>
                      Flag
                    </Button>
                    <Button className="bg-rose-400" onClick={() => moderateMutation.mutate({ reportId: report.id, status: "removed" })}>
                      Remove
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <div className="space-y-4">
          <Card className="space-y-3">
            <h2 className="text-xl font-semibold">Top contributors</h2>
            {analyticsQuery.data?.top_contributors.map((contributor) => (
              <div key={contributor.email} className="flex items-center justify-between rounded-2xl bg-white/5 px-4 py-3 text-sm">
                <span>{contributor.name}</span>
                <span>{Math.round(contributor.reputation_score)}</span>
              </div>
            ))}
          </Card>
          <Card className="space-y-3">
            <h2 className="text-xl font-semibold">Hotspots</h2>
            {hotspotsQuery.data?.map((spot, index) => (
              <div key={`${spot.latitude}-${index}`} className="rounded-2xl bg-white/5 px-4 py-3 text-sm">
                <p>{spot.dominant_category.replace(/_/g, " ")}</p>
                <p className="text-white/60">
                  {spot.latitude.toFixed(4)}, {spot.longitude.toFixed(4)} | {spot.incident_count} reports
                </p>
              </div>
            ))}
          </Card>
        </div>
      </div>
    </div>
  );
}

