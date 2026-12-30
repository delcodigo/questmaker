import { create } from "zustand";

interface UiStore {
  notice?: string;
  setNotice(notice: string | undefined): void;
}

export const useUi = create<UiStore>()((set) => ({
  setNotice: (notice) => set({ notice }),
}));
