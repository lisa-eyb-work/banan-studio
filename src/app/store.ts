import { create } from 'zustand';

export type ToolId = 'pencil' | 'eraser' | 'fill' | 'eyedropper' | 'pan';

export interface UiState {
  tool: ToolId;
  activeColor: number;
  showGrid: boolean;
  showAbout: boolean;
  panel: 'palette' | 'cost';
  panelOpen: boolean;
  status: { row: number; col: number; index: number } | null;
  setTool: (tool: ToolId) => void;
  setActiveColor: (index: number) => void;
  toggleGrid: () => void;
  setAbout: (open: boolean) => void;
  setPanel: (panel: 'palette' | 'cost') => void;
  setPanelOpen: (open: boolean) => void;
  setStatus: (status: UiState['status']) => void;
}

export const useUi = create<UiState>((set) => ({
  tool: 'pencil',
  activeColor: 0,
  showGrid: true,
  showAbout: false,
  panel: 'palette',
  panelOpen: false,
  status: null,
  setTool: (tool) => set({ tool }),
  setActiveColor: (activeColor) => set({ activeColor }),
  toggleGrid: () => set((state) => ({ showGrid: !state.showGrid })),
  setAbout: (showAbout) => set({ showAbout }),
  setPanel: (panel) => set({ panel }),
  setPanelOpen: (panelOpen) => set({ panelOpen }),
  setStatus: (status) => set({ status }),
}));
