import { startTransition, useDeferredValue, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchNearbyEnforcementZones, fetchNearbyReports } from "../api/reports";
import { MapView } from "../components/MapView";
import { QuickReportSheet } from "../components/QuickReportSheet";
import { ReportCard } from "../components/ReportCard";
import { RoutePlanner } from "../components/RoutePlanner";
import { Badge, Card, Input, Skeleton } from "../components/ui";
import { useDashboardStore } from "../features/dashboard/store";
import { useRealtimeFeed } from "../hooks/useRealtimeFeed";
import { categoryLabel } from "../lib/utils";
import { ReportCategory, RouteRecommendation } from "../types/api";

const categories: ReportCategory[] = [
  "accident",
  "police",
  "enforcement_zone",
  "roadwork",
  "traffic",
  "hazard",
  "blocked_road",
  "bad_road"
];

export function DashboardPage() {
  useRealtimeFeed();
  const [routeRecommendation, setRouteRecommendation] = useState<RouteRecommendation | null>(null);
  const searchTerm = useDashboardStore((state) => state.searchTerm);
  const selectedCategories = useDashboardStore((state) => state.selectedCategories);
  const setSearchTerm = useDashboardStore((state) => state.setSearchTerm);
  const setSelectedCategories = useDashboardStore((state) => state.setSelectedCategories);
  const deferredSearch = useDeferredValue(searchTerm);

  const reportsQuery = useQuery({
    queryKey: ["nearby-reports"],
    queryFn: () => fetchNearbyReports(30.0444, 31.2357, 12000)
  });

  const zonesQuery = useQuery({
    queryKey: ["enforcement-zones"],
    queryFn: () => fetchNearbyEnforcementZones(30.0444, 31.2357, 12000)
  });

  const filteredReports = useMemo(() => {
    const reports = reportsQuery.data?.items ?? [];
    return reports.filter((report) => {
      const categoryMatch = selectedCategories.length ? selectedCategories.includes(report.category) : true;
      const searchMatch = deferredSearch
        ? `${report.title} ${report.description ?? ""}`.toLowerCase().includes(deferredSearch.toLowerCase())
        : true;
      return categoryMatch && searchMatch;
    });
  }, [reportsQuery.data?.items, selectedCategories, deferredSearch]);

  function toggleCategory(category: ReportCategory) {
    startTransition(() => {
      setSelectedCategories(
        selectedCategories.includes(category)
          ? selectedCategories.filter((item) => item !== category)
          : [...selectedCategories, category]
      );
    });
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[1.4fr_0.9fr]">
      <section className="space-y-4">
        <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
          <Card className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-[0.3em] text-brand-300">Cairo live map</p>
                <h2 className="text-2xl font-semibold">Road awareness in real time</h2>
              </div>
              <Badge>{filteredReports.length} nearby reports</Badge>
            </div>
            <Input
              placeholder="Search Nasr City, Ring Road, Maadi..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />
            <div className="flex flex-wrap gap-2">
              {categories.map((category) => (
                <button
                  key={category}
                  className={`rounded-full px-4 py-2 text-sm transition ${
                    selectedCategories.includes(category) ? "bg-brand-500 text-slate-950" : "bg-white/5 text-white/70"
                  }`}
                  onClick={() => toggleCategory(category)}
                >
                  {categoryLabel(category)}
                </button>
              ))}
            </div>
            {reportsQuery.isLoading ? (
              <Skeleton className="h-[480px]" />
            ) : (
              <MapView reports={filteredReports} zones={zonesQuery.data?.items ?? []} routeRecommendation={routeRecommendation} />
            )}
          </Card>
          <QuickReportSheet defaultLat={30.0444} defaultLng={31.2357} />
        </div>

        <div className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
          <RoutePlanner onRouteChange={setRouteRecommendation} />
          <Card className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs uppercase tracking-[0.3em] text-brand-300">Nearby feed</p>
                <h3 className="text-xl font-semibold">Fresh reports from the road</h3>
              </div>
              {routeRecommendation && (
                <Badge>
                  ETA {routeRecommendation.recommended_route.eta_minutes} min | safety {Math.round(routeRecommendation.recommended_route.safety_score * 100)}%
                </Badge>
              )}
            </div>
            <div className="grid gap-3">
              {reportsQuery.isLoading &&
                Array.from({ length: 3 }).map((_, index) => <Skeleton key={index} className="h-32" />)}
              {filteredReports.map((report) => (
                <ReportCard key={report.id} report={report} />
              ))}
            </div>
          </Card>
        </div>
      </section>
      <aside className="space-y-4">
        <Card className="space-y-4">
          <p className="text-xs uppercase tracking-[0.3em] text-brand-300">Safety framing</p>
          <div className="space-y-2 text-sm text-white/70">
            <p>Enforcement zones are displayed as approximate awareness areas, not precise coordinates.</p>
            <p>Community confidence reflects votes, reporter reputation, report age, and nearby corroboration.</p>
          </div>
        </Card>
        <Card className="grid gap-4">
          <div className="rounded-3xl bg-gradient-to-br from-brand-500/20 to-transparent p-4">
            <p className="text-xs uppercase tracking-[0.3em] text-brand-300">Coverage</p>
            <h3 className="text-xl font-semibold">Seeded Cairo neighborhoods</h3>
          </div>
          {["Nasr City", "Heliopolis", "Maadi", "New Cairo", "Ring Road", "6th of October connector"].map((place) => (
            <div key={place} className="rounded-2xl bg-white/5 px-4 py-3 text-sm text-white/75">
              {place}
            </div>
          ))}
        </Card>
      </aside>
    </div>
  );
}

