import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { QueryClientProvider } from "@tanstack/react-query";
import { expect, test, vi } from "vitest";
import { queryClient } from "../lib/queryClient";
import { ReportDetailsPage } from "./ReportDetailsPage";

vi.mock("../api/reports", () => ({
  fetchReport: async () => ({
    id: 1,
    category: "accident",
    title: "Sample incident",
    description: "Test description",
    latitude: 30.1,
    longitude: 31.2,
    status: "active",
    confidence_score: 0.8,
    severity: 3,
    source_type: "user",
    expires_at: new Date().toISOString(),
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    user: {
      id: 1,
      full_name: "Tester",
      email: "test@example.com",
      reputation_score: 80,
      is_active: true,
      is_admin: false
    },
    comments: [],
    confirm_count: 1,
    deny_count: 0,
    upvote_count: 0,
    downvote_count: 0
  }),
  voteReport: vi.fn(),
  addComment: vi.fn()
}));

test("renders report details", async () => {
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={["/app/reports/1"]}>
        <Routes>
          <Route path="/app/reports/:reportId" element={<ReportDetailsPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );

  expect(await screen.findByText("Sample incident")).toBeInTheDocument();
});
