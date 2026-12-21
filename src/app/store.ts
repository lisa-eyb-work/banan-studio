import { create } from 'zustand';

export type ToolId = 'pencil' | 'eraser' | 'fill' | 'eyedropper' | 'pan';

export interface UiState {
  tool: ToolId;
  activeColor: number;
  showGrid: boolean;
  showAbout: boolean;
  textOpen: boolean;
  /** Index of the palette entry being edited, or `-1` for a new entry, or null when closed. */
  editingBead: number | null;
  panel: 'palette' | 'cost';
  panelOpen: boolean;
  status: { row: number; col: number; index: number } | null;
  setTool: (tool: ToolId) => void;
  setActiveColor: (index: number) => void;
  toggleGrid: () => void;
  setAbout: (open: boolean) => void;
  setTextOpen: (open: boolean) => void;
  setEditingBead: (index: number | null) => void;
  setPanel: (panel: 'palette' | 'cost') => void;
  setPanelOpen: (open: boolean) => void;
  setStatus: (status: UiState['status']) => void;
}

export const useUi = create<UiState>((set) => ({
  tool: 'pencil',
  activeColor: 0,
  showGrid: true,
  showAbout: false,
  textOpen: false,
  editingBead: null,
  panel: 'palette',
  panelOpen: false,
  status: null,
  setTool: (tool) => set({ tool }),
  setActiveColor: (activeColor) => set({ activeColor }),
  toggleGrid: () => set((state) => ({ showGrid: !state.showGrid })),
  setAbout: (showAbout) => set({ showAbout }),
  setTextOpen: (textOpen) => set({ textOpen }),
  setEditingBead: (editingBead) => set({ editingBead }),
  setPanel: (panel) => set({ panel }),
  setPanelOpen: (panelOpen) => set({ panelOpen }),
  setStatus: (status) => set({ status }),
}));
