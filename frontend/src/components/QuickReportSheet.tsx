import { FormEvent, useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { createReport } from "../api/reports";
import { queryClient } from "../lib/queryClient";
import { ReportCategory } from "../types/api";
import { Button, Card, Input, TextArea } from "./ui";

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

export function QuickReportSheet({
  defaultLat,
  defaultLng
}: {
  defaultLat: number;
  defaultLng: number;
}) {
  const [category, setCategory] = useState<ReportCategory>("traffic");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [severity, setSeverity] = useState(2);
  const [useCurrentLocation, setUseCurrentLocation] = useState(false);
  const [coordinates, setCoordinates] = useState(() => ({ latitude: defaultLat, longitude: defaultLng }));

  useEffect(() => {
    setCoordinates({ latitude: defaultLat, longitude: defaultLng });
  }, [defaultLat, defaultLng]);

  const mutation = useMutation({
    mutationFn: (nextCoordinates: { latitude: number; longitude: number }) =>
      createReport({
        category,
        title,
        description,
        severity,
        latitude: nextCoordinates.latitude,
        longitude: nextCoordinates.longitude
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["nearby-reports"] });
      toast.success("Report posted");
      setTitle("");
      setDescription("");
    },
    onError: (error: Error) => toast.error(error.message)
  });

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!title) {
      toast.error("Add a short title before submitting.");
      return;
    }

    if (useCurrentLocation && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const nextCoordinates = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude
          };
          setCoordinates(nextCoordinates);
          mutation.mutate(nextCoordinates);
          setUseCurrentLocation(false);
        },
        () => mutation.mutate(coordinates)
      );
      return;
    }

    mutation.mutate(coordinates);
  }

  return (
    <Card className="space-y-4">
      <div>
        <p className="text-xs uppercase tracking-[0.3em] text-brand-300">Quick report</p>
        <h3 className="text-xl font-semibold">Share a live road update</h3>
      </div>
      <form className="space-y-3" onSubmit={handleSubmit}>
        <div className="grid grid-cols-2 gap-2">
          {categories.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setCategory(item)}
              className={`rounded-2xl px-3 py-2 text-sm transition ${
                category === item ? "bg-brand-500 text-slate-950" : "bg-white/5 text-white/70"
              }`}
            >
              {item.replace(/_/g, " ")}
            </button>
          ))}
        </div>
        <Input placeholder="Short headline" value={title} onChange={(event) => setTitle(event.target.value)} />
        <TextArea
          placeholder="What are drivers seeing on the road?"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
        />
        <div className="flex items-center justify-between rounded-2xl bg-white/5 px-4 py-3 text-sm">
          <span>Severity</span>
          <input
            type="range"
            min="1"
            max="5"
            value={severity}
            onChange={(event) => setSeverity(Number(event.target.value))}
          />
        </div>
        <label className="flex items-center gap-2 text-sm text-white/70">
          <input type="checkbox" checked={useCurrentLocation} onChange={(event) => setUseCurrentLocation(event.target.checked)} />
          Use my current location if available
        </label>
        <Button className="w-full" disabled={mutation.isPending} type="submit">
          {mutation.isPending ? "Posting..." : "Post to Cairo live map"}
        </Button>
      </form>
    </Card>
  );
}
