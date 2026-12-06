import React, { useRef, useEffect, useState, useCallback } from 'react';
import rough from 'roughjs';
import { useWhiteboardStore } from '../../store/useWhiteboardStore';
import { renderElementToCanvas, isPointInsideElement } from '../../utils/roughRenderer';
import { CanvasElement, Point } from '../../types';
import { getSocket } from '../../socket/socketClient';

interface WhiteboardCanvasProps {
  roomCode: string;
}

export const WhiteboardCanvas: React.FC<WhiteboardCanvasProps> = ({ roomCode }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const {
    elements,
    selectedElementIds,
    activeTool,
    strokeColor,
    backgroundColor,
    strokeWidth,
    strokeStyle,
    fillStyle,
    opacity,
    roughness,
    fontSize,
    fontFamily,
    panX,
    panY,
    zoom,
    setPan,
    setZoom,
    addElement,
    updateElement,
    batchUpdateElements,
    deleteElements,
    setSelectedElementIds,
    currentUserRole,
  } = useWhiteboardStore();

  // Pointer state
  const [isPointerDown, setIsPointerDown] = useState(false);
  const [isSpacePressed, setIsSpacePressed] = useState(false);
  const [dragStartPoint, setDragStartPoint] = useState<Point>({ x: 0, y: 0 });
  const [panStart, setPanStart] = useState<Point>({ x: 0, y: 0 });

  // Currently drawing element
  const [currentElement, setCurrentElement] = useState<CanvasElement | null>(null);

  // Moving elements
  const [isMoving, setIsMoving] = useState(false);
  const [moveElementsStartPositions, setMoveElementsStartPositions] = useState<
    Map<string, { x: number; y: number }>
  >(new Map());

  // Text inline editing
  const [editingTextElement, setEditingTextElement] = useState<{
    id: string;
    x: number;
    y: number;
    text: string;
    fontSize: number;
    fontFamily: string;
    color: string;
  } | null>(null);

  // Convert screen coordinates to canvas world coordinates
  const screenToWorld = useCallback(
    (screenX: number, screenY: number): Point => {
      return {
        x: (screenX - panX) / zoom,
        y: (screenY - panY) / zoom,
      };
    },
    [panX, panY, zoom]
  );

  // Convert canvas world coordinates to screen coordinates
  const worldToScreen = useCallback(
    (worldX: number, worldY: number): Point => {
      return {
        x: worldX * zoom + panX,
        y: worldY * zoom + panY,
      };
    },
    [panX, panY, zoom]
  );

  // Redraw canvas
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    ctx.save();
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Apply scale & pan transform
    ctx.scale(dpr, dpr);
    ctx.translate(panX, panY);
    ctx.scale(zoom, zoom);

    const rc = rough.canvas(canvas);

    // Sort elements by zIndex
    const sortedElements = [...elements].sort((a, b) => (a.zIndex || 0) - (b.zIndex || 0));

    // Draw all confirmed elements
    sortedElements.forEach((el) => {
      if (!el.isDeleted) {
        renderElementToCanvas(ctx, rc, el);
      }
    });

    // Draw element currently being drawn
    if (currentElement) {
      renderElementToCanvas(ctx, rc, currentElement);
    }

    // Draw selection outlines
    if (selectedElementIds.length > 0) {
      ctx.save();
      ctx.strokeStyle = '#3b82f6';
      ctx.lineWidth = 1.5 / zoom;
      ctx.setLineDash([5 / zoom, 5 / zoom]);

      selectedElementIds.forEach((id) => {
        const el = elements.find((e) => e.id === id);
        if (el) {
          const padding = 8;
          const minX = Math.min(el.x, el.x + el.width) - padding;
          const minY = Math.min(el.y, el.y + el.height) - padding;
          const width = Math.abs(el.width) + padding * 2;
          const height = Math.abs(el.height) + padding * 2;

          ctx.strokeRect(minX, minY, width, height);

          // Draw selection handles
          const handleSize = 7 / zoom;
          ctx.fillStyle = '#ffffff';
          ctx.strokeStyle = '#3b82f6';
          ctx.setLineDash([]);

          const handles = [
            [minX, minY],
            [minX + width, minY],
            [minX + width, minY + height],
            [minX, minY + height],
          ];

          handles.forEach(([hx, hy]) => {
            ctx.fillRect(hx - handleSize / 2, hy - handleSize / 2, handleSize, handleSize);
            ctx.strokeRect(hx - handleSize / 2, hy - handleSize / 2, handleSize, handleSize);
          });
        }
      });
      ctx.restore();
    }

    ctx.restore();
  }, [elements, currentElement, selectedElementIds, panX, panY, zoom]);

  const drawRef = useRef(draw);
  useEffect(() => {
    drawRef.current = draw;
  }, [draw]);

  // Adjust canvas size for high-DPI displays only when the window actually resizes
  useEffect(() => {
    const handleResize = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const dpr = window.devicePixelRatio || 1;
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      drawRef.current();
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    draw();
  }, [draw]);

  // Track spacebar for panning
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !e.repeat && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
        setIsSpacePressed(true);
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        setIsSpacePressed(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  // Mouse wheel zoom
  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const zoomFactor = e.deltaY < 0 ? 1.08 : 0.92;
    const newZoom = Math.min(Math.max(zoom * zoomFactor, 0.1), 5);

    const mouseWorldBefore = screenToWorld(e.clientX, e.clientY);
    const newPanX = e.clientX - mouseWorldBefore.x * newZoom;
    const newPanY = e.clientY - mouseWorldBefore.y * newZoom;

    setZoom(newZoom);
    setPan(newPanX, newPanY);
  };

  // Pointer Down
  const handlePointerDown = (e: React.PointerEvent) => {
    const worldPt = screenToWorld(e.clientX, e.clientY);
    setIsPointerDown(true);
    setDragStartPoint(worldPt);

    // Viewer Mode: Read-only, only allow panning canvas
    if (currentUserRole === 'viewer') {
      setPanStart({ x: e.clientX - panX, y: e.clientY - panY });
      return;
    }

    // Pan mode (Hand tool or spacebar held)
    if (activeTool === 'hand' || isSpacePressed) {
      setPanStart({ x: e.clientX - panX, y: e.clientY - panY });
      return;
    }

    // Eraser tool
    if (activeTool === 'eraser') {
      const hit = elements.find((el) => isPointInsideElement(worldPt.x, worldPt.y, el));
      if (hit) {
        deleteElements([hit.id], true);
        const socket = getSocket();
        socket.emit('element:delete', { roomCode, elementId: hit.id });
      }
      return;
    }

    // Selection tool
    if (activeTool === 'selection') {
      // Check if clicking on an existing element
      const hit = [...elements].reverse().find((el) => isPointInsideElement(worldPt.x, worldPt.y, el));

      if (hit) {
        if (!selectedElementIds.includes(hit.id)) {
          setSelectedElementIds([hit.id]);
        }
        setIsMoving(true);

        const startMap = new Map<string, { x: number; y: number }>();
        const targetIds = selectedElementIds.includes(hit.id) ? selectedElementIds : [hit.id];
        targetIds.forEach((id) => {
          const el = elements.find((e) => e.id === id);
          if (el) startMap.set(id, { x: el.x, y: el.y });
        });
        setMoveElementsStartPositions(startMap);
      } else {
        setSelectedElementIds([]);
      }
      return;
    }

    // Text tool
    if (activeTool === 'text') {
      setEditingTextElement({
        id: `text-${Date.now()}`,
        x: worldPt.x,
        y: worldPt.y,
        text: '',
        fontSize,
        fontFamily,
        color: strokeColor,
      });
      return;
    }

    // Creation of Shape or Pencil
    const newId = `elem-${Date.now()}`;
    const baseElement: CanvasElement = {
      id: newId,
      type: activeTool,
      x: worldPt.x,
      y: worldPt.y,
      width: 0,
      height: 0,
      points: activeTool === 'pencil' ? [{ x: 0, y: 0 }] : undefined,
      strokeColor,
      backgroundColor,
      strokeWidth,
      strokeStyle,
      fillStyle,
      opacity,
      roughness,
      fontSize,
      fontFamily,
      version: 1,
      createdBy: 'me',
      zIndex: Date.now(),
    };

    setCurrentElement(baseElement);
  };

  // Pointer Move
  const handlePointerMove = (e: React.PointerEvent) => {
    // Emit cursor position for collaborator presence
    const worldPt = screenToWorld(e.clientX, e.clientY);
    const socket = getSocket();
    socket.emit('cursor:move', { roomCode, x: worldPt.x, y: worldPt.y });

    if (!isPointerDown) return;

    // Viewer Mode: only pan
    if (currentUserRole === 'viewer') {
      setPan(e.clientX - panStart.x, e.clientY - panStart.y);
      return;
    }

    // Pan movement
    if (activeTool === 'hand' || isSpacePressed) {
      setPan(e.clientX - panStart.x, e.clientY - panStart.y);
      return;
    }

    // Eraser dragging
    if (activeTool === 'eraser') {
      const hit = elements.find((el) => isPointInsideElement(worldPt.x, worldPt.y, el));
      if (hit) {
        deleteElements([hit.id], true);
        socket.emit('element:delete', { roomCode, elementId: hit.id });
      }
      return;
    }

    // Moving selected elements
    if (isMoving && moveElementsStartPositions.size > 0) {
      const dx = worldPt.x - dragStartPoint.x;
      const dy = worldPt.y - dragStartPoint.y;

      const updated = elements
        .filter((el) => moveElementsStartPositions.has(el.id))
        .map((el) => {
          const original = moveElementsStartPositions.get(el.id)!;
          return {
            ...el,
            x: original.x + dx,
            y: original.y + dy,
            version: (el.version || 0) + 1,
          };
        });

      batchUpdateElements(updated, false);
      socket.emit('elements:batch_update', { roomCode, elements: updated });
      return;
    }

    // Resizing / shaping currently drawn element
    if (currentElement) {
      if (currentElement.type === 'pencil') {
        const relX = worldPt.x - currentElement.x;
        const relY = worldPt.y - currentElement.y;
        const pts = [...(currentElement.points || []), { x: relX, y: relY }];
        setCurrentElement({ ...currentElement, points: pts });
      } else {
        const width = worldPt.x - currentElement.x;
        const height = worldPt.y - currentElement.y;
        setCurrentElement({ ...currentElement, width, height });
      }
    }
  };

  // Pointer Up
  const handlePointerUp = () => {
    setIsPointerDown(false);
    setIsMoving(false);
    setMoveElementsStartPositions(new Map());

    if (currentUserRole === 'viewer') {
      return;
    }

    if (currentElement) {
      // Check minimum dimensions so accidental clicks don't create invisible artifacts
      const isPencil = currentElement.type === 'pencil';
      const hasSize =
        isPencil
          ? (currentElement.points?.length || 0) > 1
          : Math.abs(currentElement.width) > 4 || Math.abs(currentElement.height) > 4;

      if (hasSize) {
        addElement(currentElement, true);
        const socket = getSocket();
        socket.emit('element:create', { roomCode, element: currentElement });
      }
      setCurrentElement(null);
    }
  };

  // Text editor submit
  const handleTextSubmit = (text: string) => {
    if (!editingTextElement) return;

    if (text.trim()) {
      const textElem: CanvasElement = {
        id: editingTextElement.id,
        type: 'text',
        x: editingTextElement.x,
        y: editingTextElement.y,
        width: 120,
        height: 40,
        text: text.trim(),
        strokeColor: editingTextElement.color,
        backgroundColor: 'transparent',
        strokeWidth: 1,
        strokeStyle: 'solid',
        fillStyle: 'none',
        opacity: 100,
        roughness: 0,
        fontSize: editingTextElement.fontSize,
        fontFamily: editingTextElement.fontFamily,
        version: 1,
        createdBy: 'me',
        zIndex: Date.now(),
      };

      addElement(textElem, true);
      const socket = getSocket();
      socket.emit('element:create', { roomCode, element: textElem });
    }

    setEditingTextElement(null);
  };

  const cursorClass = currentUserRole === 'viewer'
    ? 'cursor-grab active:cursor-grabbing'
    : isSpacePressed || activeTool === 'hand'
    ? 'cursor-grab active:cursor-grabbing'
    : activeTool === 'selection'
    ? 'cursor-default'
    : activeTool === 'pencil'
    ? 'cursor-crosshair'
    : activeTool === 'text'
    ? 'cursor-text'
    : activeTool === 'eraser'
    ? 'cursor-cell'
    : 'cursor-crosshair';

  return (
    <div className={`relative w-full h-full overflow-hidden canvas-grid-dots ${cursorClass}`}>
      <canvas
        ref={canvasRef}
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        className="block touch-none"
      />

      {/* Inline Textarea for typing text elements onto the canvas */}
      {editingTextElement && (
        <textarea
          autoFocus
          defaultValue={editingTextElement.text}
          onBlur={(e) => handleTextSubmit(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
              handleTextSubmit((e.target as HTMLTextAreaElement).value);
            }
          }}
          style={{
            position: 'absolute',
            left: `${worldToScreen(editingTextElement.x, editingTextElement.y).x}px`,
            top: `${worldToScreen(editingTextElement.x, editingTextElement.y).y}px`,
            fontSize: `${editingTextElement.fontSize * zoom}px`,
            fontFamily: editingTextElement.fontFamily,
            color: editingTextElement.color,
            transform: 'translate(0, 0)',
            zIndex: 40,
          }}
          className="bg-transparent border border-dashed border-emerald-500 rounded p-1 outline-none resize-none shadow-sm overflow-hidden"
          placeholder="Type something... (Ctrl+Enter to save)"
          rows={3}
          cols={20}
        />
      )}
    </div>
  );
};
