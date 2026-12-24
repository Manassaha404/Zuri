// Volatile in-memory store for Quick Notes encrypted vault session state
import { create } from "zustand";

interface QuickNoteStore {
  dek: CryptoKey | null;
  isUnlocked: boolean;
  pendingRecoveryKey: string | null;
  searchQuery: string;
  selectedTag: string | null;
  activeNoteId: string | null;

  setUnlocked: (dek: CryptoKey) => void;
  lockVault: () => void;
  setPendingRecoveryKey: (key: string | null) => void;
  clearPendingRecoveryKey: () => void;
  setSearchQuery: (q: string) => void;
  setSelectedTag: (tag: string | null) => void;
  setActiveNoteId: (id: string | null) => void;
}

export const useQuickNoteStore = create<QuickNoteStore>()((set) => ({
  dek: null,
  isUnlocked: false,
  pendingRecoveryKey: null,
  searchQuery: "",
  selectedTag: null,
  activeNoteId: null,

  setUnlocked: (dek) => set({ dek, isUnlocked: true }),

  lockVault: () =>
    set({
      dek: null,
      isUnlocked: false,
      pendingRecoveryKey: null,
      searchQuery: "",
      selectedTag: null,
      activeNoteId: null,
    }),

  setPendingRecoveryKey: (pendingRecoveryKey) => set({ pendingRecoveryKey }),

  clearPendingRecoveryKey: () => set({ pendingRecoveryKey: null }),

  setSearchQuery: (searchQuery) => set({ searchQuery }),

  setSelectedTag: (selectedTag) => set({ selectedTag }),

  setActiveNoteId: (activeNoteId) => set({ activeNoteId }),
}));
