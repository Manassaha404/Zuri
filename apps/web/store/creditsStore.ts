import { create } from "zustand";

interface CreditsUIState {
  isOpen: boolean;
  openModal: () => void;
  closeModal: () => void;
}

export const useCreditsStore = create<CreditsUIState>((set) => ({
  isOpen: false,
  openModal: () => set({ isOpen: true }),
  closeModal: () => set({ isOpen: false }),
}));
