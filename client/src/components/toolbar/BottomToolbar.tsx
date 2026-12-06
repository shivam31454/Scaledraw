import React, { useState } from 'react';
import {
  Undo2,
  Redo2,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Keyboard,
  X,
} from 'lucide-react';
import { useWhiteboardStore } from '../../store/useWhiteboardStore';

export const BottomToolbar: React.FC = () => {
  const {
    zoom,
    zoomIn,
    zoomOut,
    resetZoom,
    undo,
    redo,
    canUndo,
    canRedo,
    currentUserRole,
  } = useWhiteboardStore();

  const [showShortcuts, setShowShortcuts] = useState(false);

  return (
    <>
      <footer className="absolute bottom-4 left-1/2 -translate-x-1/2 z-30 pointer-events-auto">
        <div className="flex items-center gap-1.5 bg-white/95 backdrop-blur-md px-2 py-1.5 rounded-2xl shadow-panel border border-slate-200/80">
          {/* Undo */}
          <button
            onClick={() => undo()}
            disabled={!canUndo() || currentUserRole === 'viewer'}
            className="p-2 text-slate-700 hover:bg-slate-100 disabled:opacity-30 disabled:hover:bg-transparent rounded-xl transition-all"
            title="Undo (Ctrl+Z)"
          >
            <Undo2 className="w-4 h-4" />
          </button>

          {/* Redo */}
          <button
            onClick={() => redo()}
            disabled={!canRedo() || currentUserRole === 'viewer'}
            className="p-2 text-slate-700 hover:bg-slate-100 disabled:opacity-30 disabled:hover:bg-transparent rounded-xl transition-all"
            title="Redo (Ctrl+Y)"
          >
            <Redo2 className="w-4 h-4" />
          </button>

          <div className="h-4 w-px bg-slate-200 mx-1" />

          {/* Zoom Out */}
          <button
            onClick={zoomOut}
            className="p-2 text-slate-700 hover:bg-slate-100 rounded-xl transition-all"
            title="Zoom Out (-)"
          >
            <ZoomOut className="w-4 h-4" />
          </button>

          {/* Zoom Percentage / Reset */}
          <button
            onClick={resetZoom}
            className="px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-xl transition-all min-w-[50px] text-center"
            title="Click to reset zoom to 100%"
          >
            {Math.round(zoom * 100)}%
          </button>

          {/* Zoom In */}
          <button
            onClick={zoomIn}
            className="p-2 text-slate-700 hover:bg-slate-100 rounded-xl transition-all"
            title="Zoom In (+)"
          >
            <ZoomIn className="w-4 h-4" />
          </button>

          <div className="h-4 w-px bg-slate-200 mx-1" />

          {/* Keyboard shortcuts */}
          <button
            onClick={() => setShowShortcuts(true)}
            className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-all"
            title="Keyboard Shortcuts"
          >
            <Keyboard className="w-4 h-4" />
          </button>
        </div>
      </footer>

      {/* Shortcuts Modal */}
      {showShortcuts && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-800 text-base flex items-center gap-2">
                <Keyboard className="w-5 h-5 text-emerald-600" />
                Keyboard Shortcuts
              </h3>
              <button
                onClick={() => setShowShortcuts(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 mt-4 text-xs">
              <div className="flex justify-between items-center bg-slate-50 p-2 rounded-xl">
                <span className="text-slate-600">Selection</span>
                <kbd className="px-2 py-0.5 bg-white border border-slate-200 rounded font-mono font-bold">1 / V</kbd>
              </div>
              <div className="flex justify-between items-center bg-slate-50 p-2 rounded-xl">
                <span className="text-slate-600">Hand (Pan)</span>
                <kbd className="px-2 py-0.5 bg-white border border-slate-200 rounded font-mono font-bold">2 / H</kbd>
              </div>
              <div className="flex justify-between items-center bg-slate-50 p-2 rounded-xl">
                <span className="text-slate-600">Rectangle</span>
                <kbd className="px-2 py-0.5 bg-white border border-slate-200 rounded font-mono font-bold">3 / R</kbd>
              </div>
              <div className="flex justify-between items-center bg-slate-50 p-2 rounded-xl">
                <span className="text-slate-600">Diamond</span>
                <kbd className="px-2 py-0.5 bg-white border border-slate-200 rounded font-mono font-bold">4 / D</kbd>
              </div>
              <div className="flex justify-between items-center bg-slate-50 p-2 rounded-xl">
                <span className="text-slate-600">Circle</span>
                <kbd className="px-2 py-0.5 bg-white border border-slate-200 rounded font-mono font-bold">5 / C</kbd>
              </div>
              <div className="flex justify-between items-center bg-slate-50 p-2 rounded-xl">
                <span className="text-slate-600">Arrow</span>
                <kbd className="px-2 py-0.5 bg-white border border-slate-200 rounded font-mono font-bold">6 / A</kbd>
              </div>
              <div className="flex justify-between items-center bg-slate-50 p-2 rounded-xl">
                <span className="text-slate-600">Line</span>
                <kbd className="px-2 py-0.5 bg-white border border-slate-200 rounded font-mono font-bold">7 / L</kbd>
              </div>
              <div className="flex justify-between items-center bg-slate-50 p-2 rounded-xl">
                <span className="text-slate-600">Pencil</span>
                <kbd className="px-2 py-0.5 bg-white border border-slate-200 rounded font-mono font-bold">8 / P</kbd>
              </div>
              <div className="flex justify-between items-center bg-slate-50 p-2 rounded-xl">
                <span className="text-slate-600">Text</span>
                <kbd className="px-2 py-0.5 bg-white border border-slate-200 rounded font-mono font-bold">9 / T</kbd>
              </div>
              <div className="flex justify-between items-center bg-slate-50 p-2 rounded-xl">
                <span className="text-slate-600">Eraser</span>
                <kbd className="px-2 py-0.5 bg-white border border-slate-200 rounded font-mono font-bold">E</kbd>
              </div>
              <div className="flex justify-between items-center bg-slate-50 p-2 rounded-xl">
                <span className="text-slate-600">Undo</span>
                <kbd className="px-2 py-0.5 bg-white border border-slate-200 rounded font-mono font-bold">Ctrl + Z</kbd>
              </div>
              <div className="flex justify-between items-center bg-slate-50 p-2 rounded-xl">
                <span className="text-slate-600">Redo</span>
                <kbd className="px-2 py-0.5 bg-white border border-slate-200 rounded font-mono font-bold">Ctrl + Y</kbd>
              </div>
              <div className="flex justify-between items-center bg-slate-50 p-2 rounded-xl col-span-2">
                <span className="text-slate-600">Spacebar + Drag</span>
                <span className="text-slate-400 font-medium">Pan around canvas</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
