import { create } from "zustand";

export type Tool =
  | { type: "pen"; }
  | { type: "drag"; }
  | { type: "eraser"; }
  | {
    type: "shape";
    shape: "rect" | "circle" | "arrow";
  };

interface ToolState {
  activeTool: Tool;
  setActiveTool: (tool: Tool) => void;

  strokeColor: string;
  setStrokeColor: (color: string) => void;

  strokeWidth: number;
  setStrokeWidth: (width: number) => void;

  backgroundColor: string;
  setBackgroundColor: (color: string) => void;

  eraserWidth: number;
  setEraserWidth: (width: number) => void;
}

export const useToolStore = create<ToolState>((set) => ({
  activeTool: { type: "pen" },
  setActiveTool: (tool) => set({ activeTool: tool }),

  strokeColor: "#ffffff",
  setStrokeColor: (color) => set({ strokeColor: color }),

  strokeWidth: 2,
  setStrokeWidth: (width) => set({ strokeWidth: width }),

  backgroundColor: "#303134",
  setBackgroundColor: (color) => set({ backgroundColor: color }),

  eraserWidth: 50,
  setEraserWidth: (width) => set({ eraserWidth: width }),
}));
