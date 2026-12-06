import React from 'react';
import { usePresenceStore } from '../../store/usePresenceStore';
import { useWhiteboardStore } from '../../store/useWhiteboardStore';

export const LiveCursors: React.FC = () => {
  const { cursors } = usePresenceStore();
  const { panX, panY, zoom } = useWhiteboardStore();

  const now = Date.now();
  const activeCursors = Array.from(cursors.values()).filter(
    (c) => now - c.lastUpdated < 15000 // hide if older than 15s
  );

  return (
    <div className="absolute inset-0 pointer-events-none z-20 overflow-hidden">
      {activeCursors.map((cursor) => {
        // Convert world coordinate back to screen coordinate
        const screenX = cursor.x * zoom + panX;
        const screenY = cursor.y * zoom + panY;

        return (
          <div
            key={cursor.userId}
            className="absolute transition-transform duration-75 ease-out flex items-center gap-1 select-none pointer-events-none"
            style={{
              transform: `translate(${screenX}px, ${screenY}px)`,
              willChange: 'transform',
            }}
          >
            {/* SVG Hand-Drawn Cursor Arrow */}
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="drop-shadow-md"
            >
              <path
                d="M5.65376 12.3673H5.46026L5.31717 12.4976L0.500002 16.8829L0.500002 1.19841L11.7841 12.3673H5.65376Z"
                fill={cursor.userColor || '#3b82f6'}
                stroke="#ffffff"
                strokeWidth="1.5"
              />
            </svg>

            {/* Name pill */}
            <div
              className="px-2 py-0.5 rounded-full text-[11px] font-bold text-white shadow-md whitespace-nowrap transform translate-x-1 translate-y-2"
              style={{ backgroundColor: cursor.userColor || '#3b82f6' }}
            >
              {cursor.userName || 'Anonymous'}
            </div>
          </div>
        );
      })}
    </div>
  );
};
