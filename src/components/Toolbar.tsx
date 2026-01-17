import { Button } from "../components/ui/button";
import { Popover, PopoverTrigger, PopoverContent } from "./ui/popover";
import { useToolStore } from "../state/toolStore";
import { exportCanvasAsPDF } from "../lib/export/exportPdf";
import { BlackboardCanvasRef } from "./blackboard-canvas/types";
import PenFilled from "./icons/PenActive";
import PenOutlined from "./icons/PenOutlined";
import EraserActive from "./icons/EraserActive";
import EraserOutlined from "./icons/EraserOutlined";
import RectangleActive from "./icons/RectangleActive";
import RectangleOutlined from "./icons/RectangleOutlined";
import CircleActive from "./icons/CircleActive";
import CircleOutlined from "./icons/CircleOutlined";
import LongArrow from "./icons/LongArrow";
import HandOutlined from "./icons/HandOutlined";
import HandActive from "./icons/HandActive";
import { Slider } from "./ui/slider";
import { useRef } from "react";
import PDFFile from "./icons/PDFFile";

interface ToolbarProps {
  canvasRef: React.RefObject<BlackboardCanvasRef>;
}

export function Toolbar({ canvasRef }: ToolbarProps) {
  const { activeTool, setActiveTool, strokeWidth, setStrokeWidth, strokeColor, setStrokeColor, eraserWidth, setEraserWidth } = useToolStore();

  const colorInputRef = useRef<HTMLInputElement>(null);


  const handleExport = async () => {
    if (!canvasRef.current) return;

    try {
      // Get the canvas container to determine dimensions
      const canvasElement = document.querySelector('[id^="blackboard-canvas"]')?.parentElement as HTMLDivElement;
      if (!canvasElement) return;

      const width = canvasElement.offsetWidth;
      const height = canvasElement.offsetHeight;

      // Export as PNG using BlackboardCanvas's exportImage method
      // The exportImage method will use the canvas's natural dimensions if not specified
      const imageDataUrl = await canvasRef.current.exportImage("png", {
        width,
        height,
      });

      // Create PDF from the image
      await exportCanvasAsPDF(imageDataUrl, width, height);
    } catch (error) {
      console.error("Failed to export PDF:", error);
    }
  };

  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 bg-white backdrop-blur-sm rounded-2xl p-2 border shadow-lg">
      <Button
        variant={activeTool.type === "drag" ? "secondary" : "ghost"}
        size="icon"
        onClick={() =>
          setActiveTool({ type: "drag" })
        }
        className="rounded-xl"
      >
        {activeTool.type === "drag" ? <HandActive /> : <HandOutlined />}
      </Button>
      <Button
        variant={activeTool.type === "pen" ? "secondary" : "ghost"}
        size="icon"
        onClick={() =>
          setActiveTool({ type: "pen" })
        }
        className="rounded-xl"
      >
        {activeTool.type === "pen" ? <PenFilled /> : <PenOutlined />}
      </Button>
      <Button
        variant={activeTool.type === "eraser" ? "secondary" : "ghost"}
        onClick={() => setActiveTool({ type: "eraser" })}
        size="icon"
        className="rounded-xl"
      >
        {activeTool.type === "eraser" ? <EraserActive /> : <EraserOutlined />}
      </Button>
      <Button
        variant={(activeTool.type === "shape" && activeTool.shape === "rect") ? "secondary" : "ghost"}
        onClick={() => setActiveTool({ type: "shape", shape: "rect" })}
        size="icon"
        className="rounded-xl"
      >
        {(activeTool.type === "shape" && activeTool.shape === "rect") ? <RectangleActive /> : <RectangleOutlined />}
      </Button>
      <Button
        variant={(activeTool.type === "shape" && activeTool.shape === "circle") ? "secondary" : "ghost"}
        onClick={() => setActiveTool({ type: "shape", shape: "circle" })}
        size="icon"
        className="rounded-xl"
      >
        {(activeTool.type === "shape" && activeTool.shape === "circle") ? <CircleActive /> : <CircleOutlined />}
      </Button>
      <Button
        variant={(activeTool.type === "shape" && activeTool.shape === "arrow") ? "secondary" : "ghost"}
        onClick={() => setActiveTool({ type: "shape", shape: "arrow" })}
        size="icon"
        className="rounded-xl"
      >
        <LongArrow />
      </Button>

      <Popover>
        <PopoverTrigger className="min-w-20">
          <span className="inline-flex items-center gap-1">
            <span className="inline-block w-2 h-2 bg-black rounded-full" />
            {activeTool.type === "eraser" ? eraserWidth : strokeWidth}px
          </span>
        </PopoverTrigger>
        <PopoverContent className="w-52 bg-white rounded-2xl">
          <div className="space-y-2">
            <Slider
              value={[activeTool.type === "eraser" ? eraserWidth : strokeWidth]}
              onValueChange={([width]) =>
                activeTool.type === "eraser" ? setEraserWidth(width) : setStrokeWidth(width)
              }
              min={1}
              max={activeTool.type === "eraser" ? 100 : 50}
              step={activeTool.type === "eraser" ? 5 : 1}
            />
          </div>
        </PopoverContent>
      </Popover>

      <Button onClick={() => colorInputRef.current?.click()} size="icon" variant="ghost" className="rounded-xl overflow-hidden relative border-2 border-gray-300">
        <span className="inline-block w-full h-full" style={{ backgroundColor: strokeColor }} />
        <input
          type="color"
          ref={colorInputRef}
          value={strokeColor}
          onChange={(e) =>
            setStrokeColor(e.target.value)
          }
          className="absolute invisible"
        />
      </Button>

      <Button variant="ghost" size="icon" onClick={handleExport}>
        <PDFFile />
      </Button>
    </div>
  );
}
