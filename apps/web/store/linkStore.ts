// UI preference store for the Link Management workspace
import { create } from "zustand";
import { persist } from "zustand/middleware";

export type LinkViewMode = "grid" | "list";
export type LinkFilterKey = "all" | "favorites";
export type LinkSortBy = "newest" | "oldest" | "title";

interface LinkStore {
  viewMode: LinkViewMode;
  activeFilter: LinkFilterKey;
  selectedCollectionId: string | null;
  selectedTagName: string | null;
  searchQuery: string;
  sortBy: LinkSortBy;

  setViewMode: (mode: LinkViewMode) => void;
  setActiveFilter: (filter: LinkFilterKey) => void;
  selectCollection: (collectionId: string | null) => void;
  selectTag: (tagName: string | null) => void;
  setSearchQuery: (query: string) => void;
  setSortBy: (sort: LinkSortBy) => void;
  resetFilters: () => void;
}

export const useLinkStore = create<LinkStore>()(
  persist(
    (set) => ({
      viewMode: "grid",
      activeFilter: "all",
      selectedCollectionId: null,
      selectedTagName: null,
      searchQuery: "",
      sortBy: "newest",

      setViewMode: (viewMode) => set({ viewMode }),

      setActiveFilter: (activeFilter) =>
        set({
          activeFilter,
          selectedCollectionId: null,
          selectedTagName: null,
        }),

      selectCollection: (selectedCollectionId) =>
        set({
          selectedCollectionId,
          activeFilter: "all",
          selectedTagName: null,
        }),

      selectTag: (selectedTagName) =>
        set((state) => ({
          selectedTagName:
            state.selectedTagName === selectedTagName ? null : selectedTagName,
          activeFilter: "all",
          selectedCollectionId: null,
        })),

      setSearchQuery: (searchQuery) => set({ searchQuery }),

      setSortBy: (sortBy) => set({ sortBy }),

      resetFilters: () =>
        set({
          activeFilter: "all",
          selectedCollectionId: null,
          selectedTagName: null,
          searchQuery: "",
        }),
    }),
    {
      name: "zuri-links-ui",
      partialize: (state) => ({
        viewMode: state.viewMode,
        sortBy: state.sortBy,
      }),
    },
  ),
);
