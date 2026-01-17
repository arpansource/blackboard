import * as React from "react";
import { useCallback } from "react";
import { Canvas } from "../canvas";
import {
    CanvasPath,
    ExportImageOptions,
    ExportImageType,
    Point,
} from "../../types";
import { CanvasRef } from "../canvas/types";
import { BlackboardCanvasProps, BlackboardCanvasRef } from "./types";
import { useToolStore } from "../../state/toolStore";

type Operation = {
    type: "undo" | "redo" | "clear" | "loadPaths";
    payload?: CanvasPath[];
};

/**
 * BlackboardCanvas is a wrapper around Canvas component to provide a controlled way to manage the canvas paths.
 * It provides a set of methods to manage the canvas paths, undo, redo, clear and reset the canvas.
 *
 * @param props - Props for the BlackboardCanvas component
 * @param ref - Reference to the BlackboardCanvas component
 *
 * @returns BlackboardCanvas component
 */
export const BlackboardCanvas = React.forwardRef<
    BlackboardCanvasRef,
    BlackboardCanvasProps
>((props, ref) => {
    const {
        id = "blackboard-canvas",
        width = "100%",
        height = "100%",
        className = "",
        backgroundImage = "",
        exportWithBackgroundImage = false,
        preserveBackgroundImageAspectRatio = "none",
        allowOnlyPointerType = "all",
        style = {
            // border: "0.0625rem solid lightgray",
            // borderRadius: "0.25rem",
        },
        svgStyle = {},
        onChange = (_paths: CanvasPath[]): void => undefined,
        onStroke = (_path: CanvasPath, _isEraser: boolean): void => undefined,
        withTimestamp = false,
        withViewBox = false,
        readOnly = false,
    } = props;


    const { strokeColor, strokeWidth, backgroundColor, activeTool, eraserWidth } = useToolStore();


    const svgCanvas = React.createRef<CanvasRef>();
    const [drawMode, setDrawMode] = React.useState<boolean>(true);
    const [isDrawing, setIsDrawing] = React.useState<boolean>(false);
    const [history, setHistory] = React.useState<CanvasPath[][]>([[]]);
    const [historyPos, setHistoryPos] = React.useState<number>(0);
    const [historySynced, setHistorySynced] = React.useState<boolean>(false);
    const [currentPaths, setCurrentPaths] = React.useState<CanvasPath[]>([]);
    const [operationQueue, setOperationQueue] = React.useState<Operation[]>([]);
    const [isProcessingQueue, setIsProcessingQueue] = React.useState(false);
    
    // Shape drawing state
    const [shapeStart, setShapeStart] = React.useState<Point | null>(null);
    const [shapeEnd, setShapeEnd] = React.useState<Point | null>(null);
    const [isDrawingShape, setIsDrawingShape] = React.useState<boolean>(false);

    const addLastStroke = useCallback((): void => {
        if (!historySynced) {
            setHistory((his) => [...his.slice(0, historyPos), [...currentPaths]]);
            setHistorySynced(true);
        }
    }, [currentPaths, historyPos, historySynced]);

    const liftStrokeUp = React.useCallback((): void => {
        const lastStroke = currentPaths.slice(-1)?.[0] ?? null;

        if (lastStroke === null) {
            return;
        }

        onStroke(lastStroke, !lastStroke.drawMode);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isDrawing]);

    React.useEffect(() => {
        liftStrokeUp();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isDrawing]);

    React.useEffect(() => {
        onChange(currentPaths);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [currentPaths]);

    const processQueue = React.useCallback(async () => {
        if (isProcessingQueue || operationQueue.length === 0) return;

        setIsProcessingQueue(true);
        const operation = operationQueue[0];

        try {
            switch (operation.type) {
                case "undo":
                    if (historyPos > 0) {
                        addLastStroke();
                        setCurrentPaths(history[historyPos - 1]);
                        setHistoryPos((pos) => pos - 1);
                    }
                    break;
                case "redo":
                    if (historyPos < history.length - 1) {
                        addLastStroke();
                        setCurrentPaths(history[historyPos + 1]);
                        setHistoryPos((pos) => pos + 1);
                    }
                    break;
                case "clear":
                    addLastStroke();
                    setCurrentPaths([]);
                    setHistory((his) => [...his.slice(0, historyPos + 1), []]);
                    setHistoryPos((pos) => pos + 1);
                    break;
                case "loadPaths":
                    if (operation.payload) {
                        addLastStroke();
                        setCurrentPaths((paths) => {
                            const newPaths = [...paths, ...operation.payload!];
                            setHistory((his) => {
                                const newHistoryPos = historyPos + 1;
                                setHistoryPos(newHistoryPos);
                                return [...his.slice(0, newHistoryPos), newPaths];
                            });
                            return newPaths;
                        });
                    }
                    break;
                default:
                    throw new Error(`Unknown operation type: ${operation.type}`);
            }
        } finally {
            setOperationQueue((queue) => queue.slice(1));
            setIsProcessingQueue(false);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [
        operationQueue,
        isProcessingQueue,
        historyPos,
        history,
        currentPaths,
        addLastStroke,
    ]);

    React.useEffect(() => {
        processQueue();
    }, [processQueue, operationQueue]);

    const enqueueOperation = useCallback((operation: Operation) => {
        setOperationQueue((queue) => [...queue, operation]);
    }, []);

    React.useImperativeHandle(
        ref,
        () => ({
            eraseMode: (erase: boolean): void => {
                setDrawMode(!erase);
            },
            clearCanvas: (): void => {
                enqueueOperation({ type: "clear" });
            },
            undo: (): void => {
                enqueueOperation({ type: "undo" });
            },
            redo: (): void => {
                enqueueOperation({ type: "redo" });
            },
            exportImage: (
                imageType: ExportImageType,
                options?: ExportImageOptions,
            ): Promise<string> => {
                const exportImage = svgCanvas.current?.exportImage;

                if (!exportImage) {
                    throw Error("Export function called before canvas loaded");
                } else {
                    return exportImage(imageType, options);
                }
            },
            exportSvg: (): Promise<string> =>
                new Promise<string>((resolve, reject) => {
                    const exportSvg = svgCanvas.current?.exportSvg;

                    if (!exportSvg) {
                        reject(Error("Export function called before canvas loaded"));
                    } else {
                        exportSvg()
                            .then((data) => {
                                resolve(data);
                            })
                            .catch((e) => {
                                reject(e);
                            });
                    }
                }),
            exportPaths: (): Promise<CanvasPath[]> =>
                new Promise<CanvasPath[]>((resolve, reject) => {
                    try {
                        resolve(currentPaths);
                    } catch (e) {
                        reject(e);
                    }
                }),
            loadPaths: (paths: CanvasPath[]): void => {
                enqueueOperation({ type: "loadPaths", payload: paths });
            },
            getSketchingTime: (): Promise<number> =>
                new Promise<number>((resolve, reject) => {
                    if (!withTimestamp) {
                        reject(new Error("Set 'withTimestamp' prop to get sketching time"));
                    }

                    try {
                        const sketchingTime = currentPaths.reduce(
                            (totalSketchingTime, path) => {
                                const startTimestamp = path.startTimestamp ?? 0;
                                const endTimestamp = path.endTimestamp ?? 0;

                                return totalSketchingTime + (endTimestamp - startTimestamp);
                            },
                            0,
                        );

                        resolve(sketchingTime);
                    } catch (e) {
                        reject(e);
                    }
                }),
            resetCanvas: (): void => {
                setHistory([]);
                setHistoryPos(0);
                setCurrentPaths([]);
                setOperationQueue([]);
            },
        }),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [
            currentPaths,
            history,
            historyPos,
            svgCanvas,
            withTimestamp,
            addLastStroke,
            enqueueOperation,
        ],
    );

    const handlePointerDown = (point: Point, isEraser = false): void => {
        // Don't draw if drag tool is active
        if (activeTool.type === "drag") {
            return;
        }

        // Handle shape drawing
        if (activeTool.type === "shape") {
            setShapeStart(point);
            setShapeEnd(point);
            setIsDrawingShape(true);
            return;
        }

        setIsDrawing(true);

        // Check if eraser tool is active
        const isEraserTool = activeTool.type === "eraser" || isEraser;
        const isDraw = !isEraserTool && drawMode;

        let stroke: CanvasPath = {
            drawMode: isDraw,
            strokeColor: isDraw ? strokeColor : "#000000", // Eraser using mask
            strokeWidth: isDraw ? strokeWidth : (activeTool.type === "eraser" ? eraserWidth : strokeWidth),
            paths: [point],
        };

        if (withTimestamp) {
            stroke = {
                ...stroke,
                startTimestamp: Date.now(),
                endTimestamp: 0,
            };
        }
        addLastStroke();
        setHistoryPos((pos) => pos + 1);
        setHistorySynced(false);
        setCurrentPaths((paths) => [...paths, stroke]);
    };

    const handlePointerMove = (point: Point): void => {
        // Handle shape preview
        if (isDrawingShape && shapeStart) {
            setShapeEnd(point);
            return;
        }

        if (!isDrawing) return;

        const currentStroke = currentPaths.slice(-1)[0];
        const updatedStroke = {
            ...currentStroke,
            paths: [...currentStroke.paths, point],
        };
        setCurrentPaths((paths) => [...paths.slice(0, -1), updatedStroke]);
    };

    // Convert shape to path
    const shapeToPath = React.useCallback((start: Point, end: Point, shapeType: "rect" | "circle" | "arrow"): Point[] => {
        switch (shapeType) {
            case "rect": {
                const minX = Math.min(start.x, end.x);
                const minY = Math.min(start.y, end.y);
                const maxX = Math.max(start.x, end.x);
                const maxY = Math.max(start.y, end.y);
                return [
                    { x: minX, y: minY },
                    { x: maxX, y: minY },
                    { x: maxX, y: maxY },
                    { x: minX, y: maxY },
                    { x: minX, y: minY }, // Close the rectangle
                ];
            }
            case "circle": {
                // Circle center is fixed at the start point
                // Radius is the distance from start to end
                const centerX = start.x;
                const centerY = start.y;
                const radius = Math.sqrt(
                    Math.pow(end.x - start.x, 2) + Math.pow(end.y - start.y, 2)
                );
                
                // Generate points for a circle
                const points: Point[] = [];
                const steps = 64;
                for (let i = 0; i <= steps; i++) {
                    const angle = (i / steps) * 2 * Math.PI;
                    points.push({
                        x: centerX + radius * Math.cos(angle),
                        y: centerY + radius * Math.sin(angle),
                    });
                }
                return points;
            }
            case "arrow": {
                const width = end.x - start.x;
                const height = end.y - start.y;
                const arrowLength = Math.sqrt(width * width + height * height);
                const arrowHeadLength = Math.min(arrowLength * 0.3, 50);
                const angle = Math.atan2(end.y - start.y, end.x - start.x);
                
                // Arrow line
                const lineEndX = end.x - arrowHeadLength * Math.cos(angle);
                const lineEndY = end.y - arrowHeadLength * Math.sin(angle);
                
                // Arrow head points
                const headAngle1 = angle + Math.PI - Math.PI / 6;
                const headAngle2 = angle + Math.PI + Math.PI / 6;
                
                return [
                    start,
                    { x: lineEndX, y: lineEndY },
                    {
                        x: lineEndX + arrowHeadLength * 0.6 * Math.cos(headAngle1),
                        y: lineEndY + arrowHeadLength * 0.6 * Math.sin(headAngle1),
                    },
                    end,
                    {
                        x: lineEndX + arrowHeadLength * 0.6 * Math.cos(headAngle2),
                        y: lineEndY + arrowHeadLength * 0.6 * Math.sin(headAngle2),
                    },
                    { x: lineEndX, y: lineEndY },
                ];
            }
        }
    }, []);

    const handlePointerUp = (): void => {
        // Handle shape commit
        if (isDrawingShape && shapeStart && shapeEnd && activeTool.type === "shape") {
            const shapePath = shapeToPath(shapeStart, shapeEnd, activeTool.shape);
            const stroke: CanvasPath = withTimestamp
                ? {
                      drawMode: true,
                      strokeColor: strokeColor,
                      strokeWidth: strokeWidth,
                      paths: shapePath,
                      isShape: true, // Mark as shape to use linear commands
                      startTimestamp: Date.now(),
                      endTimestamp: Date.now(),
                  }
                : {
                      drawMode: true,
                      strokeColor: strokeColor,
                      strokeWidth: strokeWidth,
                      paths: shapePath,
                      isShape: true, // Mark as shape to use linear commands
                  };

            addLastStroke();
            setHistoryPos((pos) => pos + 1);
            setHistorySynced(false);
            setCurrentPaths((paths) => [...paths, stroke]);

            setIsDrawingShape(false);
            setShapeStart(null);
            setShapeEnd(null);
            return;
        }

        if (!isDrawing) {
            return;
        }

        const currentStroke = currentPaths.slice(-1)?.[0] ?? null;

        setIsDrawing(false);

        if (!withTimestamp) {
            return;
        }

        if (currentStroke === null) {
            return;
        }

        const updatedStroke = {
            ...currentStroke,
            endTimestamp: Date.now(),
        };

        setCurrentPaths((paths) => [...paths.slice(0, -1), updatedStroke]);
    };

    // Create preview shape path if drawing shape
    const previewShapePath = React.useMemo(() => {
        if (isDrawingShape && shapeStart && shapeEnd && activeTool.type === "shape") {
            return shapeToPath(shapeStart, shapeEnd, activeTool.shape);
        }
        return null;
    }, [isDrawingShape, shapeStart, shapeEnd, activeTool, shapeToPath]);

    // Add preview shape to paths temporarily for rendering
    const pathsWithPreview = React.useMemo(() => {
        if (previewShapePath) {
            const previewPath: CanvasPath = {
                drawMode: true,
                strokeColor: strokeColor,
                strokeWidth: strokeWidth,
                paths: previewShapePath,
                isShape: true, // Mark as shape to use linear commands
            };
            return [...currentPaths, previewPath];
        }
        return currentPaths;
    }, [currentPaths, previewShapePath, strokeColor, strokeWidth]);

    return (
        <Canvas
            ref={svgCanvas}
            id={id}
            width={width}
            height={height}
            className={className}
            canvasColor={backgroundColor}
            backgroundImage={backgroundImage}
            exportWithBackgroundImage={exportWithBackgroundImage}
            preserveBackgroundImageAspectRatio={preserveBackgroundImageAspectRatio}
            allowOnlyPointerType={allowOnlyPointerType}
            style={style}
            svgStyle={svgStyle}
            paths={pathsWithPreview}
            isDrawing={isDrawing || isDrawingShape}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            withViewBox={withViewBox}
            readOnly={readOnly}
        />
    );
});

BlackboardCanvas.displayName = "BlackboardCanvas";