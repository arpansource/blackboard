import { useRef } from "react";
import { BlackboardCanvasRef } from "./components/blackboard-canvas/types";
import { InfiniteCanvas } from "./components/infinite-canvas";
import { Toolbar } from "./components/Toolbar";

function App() {
  const canvasRef = useRef<BlackboardCanvasRef>(null);

  return (
    <div className="w-screen h-screen overflow-hidden bg-black relative">
      <InfiniteCanvas canvasRef={canvasRef} />
      <Toolbar canvasRef={canvasRef} />
    </div>
  );
}

export default App;
