import { create } from "zustand";
import { Report, ReportCategory } from "../../types/api";

interface DashboardState {
  selectedCategories: ReportCategory[];
  searchTerm: string;
  activeReport: Report | null;
  setSelectedCategories: (categories: ReportCategory[]) => void;
  setSearchTerm: (value: string) => void;
  setActiveReport: (report: Report | null) => void;
}

export const useDashboardStore = create<DashboardState>((set) => ({
  selectedCategories: [],
  searchTerm: "",
  activeReport: null,
  setSelectedCategories: (selectedCategories) => set({ selectedCategories }),
  setSearchTerm: (searchTerm) => set({ searchTerm }),
  setActiveReport: (activeReport) => set({ activeReport })
}));

