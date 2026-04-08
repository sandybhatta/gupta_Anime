import { create } from 'zustand';

const useScrollStore = create((set) => ({
  progress: 0,
  setProgress: (progress) => set({ progress }),
}));

export default useScrollStore;
