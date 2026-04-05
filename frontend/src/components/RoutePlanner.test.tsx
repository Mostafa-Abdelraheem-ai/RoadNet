import { fireEvent, render, screen } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { expect, test, vi } from "vitest";
import { queryClient } from "../lib/queryClient";
import { RoutePlanner } from "./RoutePlanner";

vi.mock("../api/reports", () => ({
  recommendRoute: async () => ({
    recommended_route: {
      provider: "mock",
      eta_minutes: 18,
      distance_km: 14.2,
      geometry: [],
      hazard_counts: {},
      enforcement_zone_warnings: 1,
      safety_score: 0.81
    },
    alternative_routes: []
  })
}));

test("shows route result after submit", async () => {
  render(
    <QueryClientProvider client={queryClient}>
      <RoutePlanner onRouteChange={() => undefined} />
    </QueryClientProvider>
  );

  fireEvent.click(screen.getByText("Recommend route"));
  expect(await screen.findByText("Recommended route")).toBeInTheDocument();
});
