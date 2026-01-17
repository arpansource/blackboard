import * as React from "react";
import { BlackboardCanvas } from "../blackboard-canvas";
import { BlackboardCanvasRef } from "../blackboard-canvas/types";
import { useToolStore } from "../../state/toolStore";
interface InfiniteCanvasProps {
  canvasRef: React.RefObject<BlackboardCanvasRef>;
}

// Canvas starts at viewport size, grows dynamically in height
const INITIAL_CANVAS_HEIGHT = window.innerHeight * 2; // Start with 2x viewport height
const GROWTH_INCREMENT = window.innerHeight; // Grow by one viewport height at a time

export const InfiniteCanvas: React.FC<InfiniteCanvasProps> = ({ canvasRef }) => {
  const { activeTool } = useToolStore();
  const containerRef = React.useRef<HTMLDivElement>(null);
  const canvasHeightRef = React.useRef<number>(INITIAL_CANVAS_HEIGHT);
  const [isPanning, setIsPanning] = React.useState(false);
  const [panStart, setPanStart] = React.useState<{ clientX: number; clientY: number; scrollLeft: number; scrollTop: number } | null>(null);
  const [canvasHeight, setCanvasHeight] = React.useState(INITIAL_CANVAS_HEIGHT);

  // Initialize scroll position to top
  React.useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollLeft = 0;
      containerRef.current.scrollTop = 0;
    }
  }, []);

  // Handle panning when drag tool is active
  const handlePointerDown = React.useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      // Only handle panning if drag tool is active and it's a left mouse button
      if (activeTool.type === "drag" && e.button === 0 && containerRef.current) {
        setIsPanning(true);
        setPanStart({
          clientX: e.clientX,
          clientY: e.clientY,
          scrollLeft: containerRef.current.scrollLeft,
          scrollTop: containerRef.current.scrollTop,
        });
        e.preventDefault();
        e.stopPropagation();
      }
    },
    [activeTool.type]
  );

  const handlePointerMove = React.useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (isPanning && activeTool.type === "drag" && panStart && containerRef.current) {
        const deltaX = e.clientX - panStart.clientX;
        const deltaY = e.clientY - panStart.clientY;
        
        containerRef.current.scrollLeft = panStart.scrollLeft - deltaX;
        containerRef.current.scrollTop = panStart.scrollTop - deltaY;
        
        e.preventDefault();
        e.stopPropagation();
      }
    },
    [isPanning, activeTool.type, panStart]
  );

  const handlePointerUp = React.useCallback(() => {
    if (isPanning) {
      setIsPanning(false);
      setPanStart(null);
    }
  }, [isPanning]);

  // Grow canvas height when scrolling down
  React.useEffect(() => {
    const handleScroll = () => {
      if (containerRef.current) {
        const { scrollTop, scrollHeight, clientHeight } = containerRef.current;
        // If user scrolls near the bottom, grow the canvas
        const threshold = scrollHeight - clientHeight - window.innerHeight; // One viewport height before bottom
        if (scrollTop > threshold) {
          const newHeight = canvasHeightRef.current + GROWTH_INCREMENT;
          canvasHeightRef.current = newHeight;
          setCanvasHeight(newHeight);
        }
      }
    };

    const container = containerRef.current;
    if (container) {
      container.addEventListener("scroll", handleScroll);
      return () => {
        container.removeEventListener("scroll", handleScroll);
      };
    }
  }, [canvasHeight]);

  // Prevent default scrolling when using drag tool
  React.useEffect(() => {
    const handleWheel = (e: WheelEvent) => {
      if (activeTool.type === "drag" && containerRef.current) {
        e.preventDefault();
        containerRef.current.scrollLeft += e.deltaX;
        containerRef.current.scrollTop += e.deltaY;
      }
    };

    const container = containerRef.current;
    if (container) {
      container.addEventListener("wheel", handleWheel, { passive: false });
      return () => {
        container.removeEventListener("wheel", handleWheel);
      };
    }
  }, [activeTool.type]);

  return (
    <>
      <style>{`
        #infinite-canvas-container::-webkit-scrollbar {
          display: none; /* Chrome, Safari, Opera */
        }
        #infinite-canvas-container {
          scrollbar-width: none; /* Firefox */
          -ms-overflow-style: none; /* IE/Edge */
        }
      `}</style>
      <div
        id="infinite-canvas-container"
        ref={containerRef}
        className="w-full h-full overflow-x-hidden overflow-y-auto"
        style={{
          cursor: activeTool.type === "drag" ? (isPanning ? "grabbing" : "grab") : "default",
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
      <div
        style={{
          width: "100%",
          height: canvasHeight,
          position: "relative",
        }}
      >
        <div
          style={{
            pointerEvents: activeTool.type === "drag" && isPanning ? "none" : "auto",
            width: "100%",
            height: "100%",
          }}
        >
          <BlackboardCanvas 
            ref={canvasRef}
            width="100%"
            height="100%"
          />
        </div>
      </div>
      </div>
    </>
  );
};
