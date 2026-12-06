"use client";

// Small overview map in the bottom-right corner showing full diagram layout and draggable view frame
import { memo, useMemo, useRef, useState } from "react";
import { useDiagramStudioStore } from "@/store/diagramStudioStore";

interface MiniMapProps {
  viewportWidth: number;
  viewportHeight: number;
}

export const MiniMap = memo(function MiniMap({
  viewportWidth,
  viewportHeight,
}: MiniMapProps) {
  const elements = useDiagramStudioStore((s) => s.elements);
  const panX = useDiagramStudioStore((s) => s.panX);
  const panY = useDiagramStudioStore((s) => s.panY);
  const zoom = useDiagramStudioStore((s) => s.zoom);
  const setPan = useDiagramStudioStore((s) => s.setPan);
  const mapRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const mapW = 160;
  const mapH = 100;

  // Memoize bounding box and element rects so pan/zoom doesn't recompute them
  const { minX, minY, scale, elementRects } = useMemo(() => {
    let bMinX = -100;
    let bMinY = -100;
    let bMaxX = 1200;
    let bMaxY = 900;

    for (const el of elements) {
      bMinX = Math.min(bMinX, el.x - 100);
      bMinY = Math.min(bMinY, el.y - 100);
      bMaxX = Math.max(bMaxX, el.x + el.width + 100);
      bMaxY = Math.max(bMaxY, el.y + el.height + 100);
    }

    const sceneW = bMaxX - bMinX;
    const sceneH = bMaxY - bMinY;
    const sc = Math.min(mapW / sceneW, mapH / sceneH);

    const rects = elements
      .filter((el) => el.type !== "connector")
      .map((el) => ({
        id: el.id,
        rx: (el.x - bMinX) * sc,
        ry: (el.y - bMinY) * sc,
        rw: Math.max(2, el.width * sc),
        rh: Math.max(2, el.height * sc),
        fill: el.fill || "#3b82f6",
        stroke: el.stroke || "#3b82f6",
      }));

    return { minX: bMinX, minY: bMinY, scale: sc, elementRects: rects };
  }, [elements]);

  if (elements.length === 0) return null;

  // Viewport rectangle inside minimap
  const viewX = (-panX / zoom - minX) * scale;
  const viewY = (-panY / zoom - minY) * scale;
  const viewW = (viewportWidth / zoom) * scale;
  const viewH = (viewportHeight / zoom) * scale;

  const handleMinimapInteraction = (e: React.MouseEvent) => {
    if (!mapRef.current) return;
    const rect = mapRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    // Convert minimap point to scene point
    const sceneTargetX = minX + clickX / scale;
    const sceneTargetY = minY + clickY / scale;

    const newPanX = viewportWidth / 2 - sceneTargetX * zoom;
    const newPanY = viewportHeight / 2 - sceneTargetY * zoom;

    setPan(newPanX, newPanY);
  };

  return (
    <div
      ref={mapRef}
      onClick={handleMinimapInteraction}
      onMouseDown={() => setIsDragging(true)}
      onMouseUp={() => setIsDragging(false)}
      onMouseMove={(e) => {
        if (isDragging) handleMinimapInteraction(e);
      }}
      className="absolute bottom-4 right-4 z-30 h-[100px] w-[160px] rounded-xl border border-[var(--h)] bg-[var(--bg)]/95 shadow-lg overflow-hidden cursor-pointer select-none"
    >
      <svg className="h-full w-full pointer-events-none">
        {/* Simplified element boxes */}
        {elementRects.map((r) => (
          <rect
            key={r.id}
            x={r.rx}
            y={r.ry}
            width={r.rw}
            height={r.rh}
            rx={1}
            fill={r.fill}
            stroke={r.stroke}
            strokeWidth={0.5}
            opacity={0.7}
          />
        ))}

        {/* Current Viewport Frame */}
        <rect
          x={Math.max(0, viewX)}
          y={Math.max(0, viewY)}
          width={Math.max(10, Math.min(mapW, viewW))}
          height={Math.max(10, Math.min(mapH, viewH))}
          fill="#3b82f6"
          fillOpacity={0.15}
          stroke="#3b82f6"
          strokeWidth={1.5}
          rx={2}
        />
      </svg>
      <div className="absolute top-1 left-2 text-[9px] font-mono font-bold text-[var(--m)] opacity-60">
        Overview
      </div>
    </div>
  );
});
