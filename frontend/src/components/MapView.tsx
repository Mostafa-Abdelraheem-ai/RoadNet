import { useEffect, useMemo, useRef } from "react";
import mapboxgl, { GeoJSONSource } from "mapbox-gl";
import { env } from "../lib/env";
import { EnforcementZone, Report, RouteRecommendation } from "../types/api";

mapboxgl.accessToken = env.mapboxToken;

function buildGeoJson(reports: Report[]) {
  return {
    type: "FeatureCollection" as const,
    features: reports.map((report) => ({
      type: "Feature" as const,
      properties: {
        id: report.id,
        title: report.title,
        category: report.category
      },
      geometry: {
        type: "Point" as const,
        coordinates: [report.longitude, report.latitude]
      }
    }))
  };
}

export function MapView({
  reports,
  zones,
  routeRecommendation
}: {
  reports: Report[];
  zones: EnforcementZone[];
  routeRecommendation: RouteRecommendation | null;
}) {
  const mapRef = useRef<HTMLDivElement | null>(null);
  const instanceRef = useRef<mapboxgl.Map | null>(null);
  const geoJson = useMemo(() => buildGeoJson(reports), [reports]);

  useEffect(() => {
    if (!mapRef.current || instanceRef.current || !env.mapboxToken) return;

    const map = new mapboxgl.Map({
      container: mapRef.current,
      style: "mapbox://styles/mapbox/dark-v11",
      center: [31.2357, 30.0444],
      zoom: 10
    });

    map.on("load", () => {
      map.addSource("reports", {
        type: "geojson",
        data: geoJson,
        cluster: true,
        clusterRadius: 45
      });

      map.addLayer({
        id: "report-clusters",
        type: "circle",
        source: "reports",
        filter: ["has", "point_count"],
        paint: {
          "circle-color": "#11a98f",
          "circle-radius": 18
        }
      });

      map.addLayer({
        id: "report-points",
        type: "circle",
        source: "reports",
        filter: ["!", ["has", "point_count"]],
        paint: {
          "circle-color": "#ff7a59",
          "circle-radius": 8,
          "circle-stroke-width": 2,
          "circle-stroke-color": "#081018"
        }
      });

      map.addSource("zones", {
        type: "geojson",
        data: {
          type: "FeatureCollection",
          features: zones.map((zone) => ({
            type: "Feature",
            properties: {
              id: zone.id,
              label: zone.label,
              radius: zone.radius_meters
            },
            geometry: {
              type: "Point",
              coordinates: [zone.center_longitude, zone.center_latitude]
            }
          }))
        }
      });

      map.addLayer({
        id: "zones",
        type: "circle",
        source: "zones",
        paint: {
          "circle-color": "rgba(245, 158, 11, 0.18)",
          "circle-radius": 16,
          "circle-stroke-color": "#f59e0b",
          "circle-stroke-width": 1
        }
      });

      map.addSource("route", {
        type: "geojson",
        data: {
          type: "FeatureCollection",
          features: []
        }
      });

      map.addLayer({
        id: "route-line",
        type: "line",
        source: "route",
        paint: {
          "line-color": "#11a98f",
          "line-width": 5
        }
      });
    });

    instanceRef.current = map;
    return () => map.remove();
  }, [geoJson, zones]);

  useEffect(() => {
    const source = instanceRef.current?.getSource("reports") as GeoJSONSource | undefined;
    source?.setData(geoJson);
  }, [geoJson]);

  useEffect(() => {
    const source = instanceRef.current?.getSource("zones") as GeoJSONSource | undefined;
    source?.setData({
      type: "FeatureCollection",
      features: zones.map((zone) => ({
        type: "Feature",
        properties: {
          id: zone.id,
          label: zone.label,
          radius: zone.radius_meters
        },
        geometry: {
          type: "Point",
          coordinates: [zone.center_longitude, zone.center_latitude]
        }
      }))
    });
  }, [zones]);

  useEffect(() => {
    const source = instanceRef.current?.getSource("route") as GeoJSONSource | undefined;
    if (!source) return;

    const coordinates = routeRecommendation?.recommended_route.geometry ?? [];
    source.setData({
      type: "FeatureCollection",
      features: coordinates.length
        ? [
            {
              type: "Feature",
              properties: {},
              geometry: {
                type: "LineString",
                coordinates
              }
            }
          ]
        : []
    });
  }, [routeRecommendation]);

  if (!env.mapboxToken) {
    return (
      <div className="flex h-[480px] items-center justify-center rounded-[2rem] border border-dashed border-white/10 bg-slate-900/60 text-center text-sm text-white/60">
        Add `VITE_MAPBOX_TOKEN` to see the live Cairo map. The rest of the dashboard still works with seeded data.
      </div>
    );
  }

  return <div ref={mapRef} className="h-[480px] rounded-[2rem] shadow-glow" />;
}
