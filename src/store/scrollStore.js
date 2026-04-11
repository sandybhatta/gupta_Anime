import { create } from 'zustand';

const useScrollStore = create((set) => ({
  progress: 0,
  manifestoX: 0,
  sphereProgress: 0,
  isScrolling: false,
  placeholderPositions: {},
  mousePos: { x: 0, y: 0 },
  setProgress: (progress) => set({ progress }),
  setManifestoX: (manifestoX) => set({ manifestoX }),
  setSphereProgress: (sphereProgress) => set({ sphereProgress }),
  setIsScrolling: (isScrolling) => set({ isScrolling }),
  setPlaceholderPositions: (positions) => 
    set((state) => ({ 
      placeholderPositions: { ...state.placeholderPositions, ...positions } 
    })),
  setMousePos: (x, y) => set({ mousePos: { x, y } }),
}));

export default useScrollStore;
