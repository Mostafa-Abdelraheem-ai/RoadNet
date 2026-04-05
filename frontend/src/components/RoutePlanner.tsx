import { FormEvent, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { recommendRoute } from "../api/reports";
import { RoutePreference, RouteRecommendation } from "../types/api";
import { Button, Card, Input } from "./ui";

interface Props {
  onRouteChange: (route: RouteRecommendation | null) => void;
}

export function RoutePlanner({ onRouteChange }: Props) {
  const [origin, setOrigin] = useState("30.0444,31.2357");
  const [destination, setDestination] = useState("30.0280,31.4913");
  const [preference, setPreference] = useState<RoutePreference>("balanced");

  const mutation = useMutation({
    mutationFn: async () => {
      const [originLat, originLng] = origin.split(",").map(Number);
      const [destLat, destLng] = destination.split(",").map(Number);
      return recommendRoute({
        origin: { lat: originLat, lng: originLng },
        destination: { lat: destLat, lng: destLng },
        preference
      });
    },
    onSuccess: (data) => onRouteChange(data)
  });

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    mutation.mutate();
  }

  return (
    <Card className="space-y-4">
      <div>
        <p className="text-xs uppercase tracking-[0.3em] text-brand-300">Route planner</p>
        <h3 className="text-xl font-semibold">Balance ETA with road safety</h3>
      </div>
      <form className="space-y-3" onSubmit={handleSubmit}>
        <Input aria-label="origin" value={origin} onChange={(event) => setOrigin(event.target.value)} placeholder="lat,lng" />
        <Input
          aria-label="destination"
          value={destination}
          onChange={(event) => setDestination(event.target.value)}
          placeholder="lat,lng"
        />
        <div className="grid grid-cols-3 gap-2">
          {(["fastest", "safest", "balanced"] as RoutePreference[]).map((item) => (
            <button
              key={item}
              type="button"
              className={`rounded-2xl px-3 py-2 text-sm capitalize ${
                preference === item ? "bg-brand-500 text-slate-950" : "bg-white/5 text-white/70"
              }`}
              onClick={() => setPreference(item)}
            >
              {item}
            </button>
          ))}
        </div>
        <Button className="w-full" type="submit">
          {mutation.isPending ? "Calculating..." : "Recommend route"}
        </Button>
      </form>
      {mutation.data && (
        <div className="rounded-2xl bg-slate-900/70 p-4 text-sm text-white/80">
          <p className="font-semibold text-white">Recommended route</p>
          <p>ETA {mutation.data.recommended_route.eta_minutes} min</p>
          <p>Distance {mutation.data.recommended_route.distance_km} km</p>
          <p>Safety score {Math.round(mutation.data.recommended_route.safety_score * 100)}%</p>
          <p>Enforcement zone warnings {mutation.data.recommended_route.enforcement_zone_warnings}</p>
        </div>
      )}
    </Card>
  );
}

