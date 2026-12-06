import React, { useState } from 'react';
import {
  SlidersHorizontal,
  ChevronRight,
  Trash2,
  BringToFront,
  SendToBack,
} from 'lucide-react';
import { useWhiteboardStore } from '../../store/useWhiteboardStore';
import { FillStyle, StrokeStyle } from '../../types';

const STROKE_COLORS = [
  '#1e1e1e', // Charcoal Black
  '#e03131', // Crimson Red
  '#2f9e44', // Forest Green
  '#1971c2', // Cobalt Blue
  '#f08c00', // Sun Amber
  '#9c36b5', // Purple
  '#099268', // Teal
  '#fd7e14', // Warm Orange
];

const BG_COLORS = [
  'transparent',
  '#ffc9c9', // Pastel Red
  '#b2f2bb', // Pastel Green
  '#a5d8ff', // Pastel Blue
  '#ffec99', // Pastel Yellow
  '#eebefa', // Pastel Purple
  '#c3fae8', // Pastel Teal
  '#ffffff', // Pure White
];

export const RightToolbar: React.FC = () => {
  const [isOpen, setIsOpen] = useState(true);
  const {
    strokeColor,
    backgroundColor,
    strokeWidth,
    strokeStyle,
    fillStyle,
    opacity,
    roughness,
    fontSize,
    setStyling,
    selectedElementIds,
    deleteElements,
    elements,
    batchUpdateElements,
    currentUserRole,
  } = useWhiteboardStore();

  if (currentUserRole === 'viewer') return null;

  const hasSelection = selectedElementIds.length > 0;

  const handleBringForward = () => {
    if (!hasSelection) return;
    const updated = elements.map((el) => {
      if (selectedElementIds.includes(el.id)) {
        return { ...el, zIndex: (el.zIndex || 0) + 1 };
      }
      return el;
    });
    batchUpdateElements(updated, true);
  };

  const handleSendBackward = () => {
    if (!hasSelection) return;
    const updated = elements.map((el) => {
      if (selectedElementIds.includes(el.id)) {
        return { ...el, zIndex: Math.max(0, (el.zIndex || 0) - 1) };
      }
      return el;
    });
    batchUpdateElements(updated, true);
  };

  return (
    <aside className="absolute top-16 right-3 z-30 pointer-events-auto">
      {isOpen ? (
        <div className="w-64 bg-white/95 backdrop-blur-md p-3.5 rounded-2xl shadow-panel border border-slate-200/80 max-h-[calc(100vh-140px)] overflow-y-auto">
          {/* Header */}
          <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-slate-100">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
              <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-600" />
              <span>{hasSelection ? 'Element Properties' : 'Drawing Styles'}</span>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
              title="Collapse properties"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-3.5 text-xs">
            {/* Stroke Color */}
            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1.5">
                Stroke Color
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {STROKE_COLORS.map((c) => (
                  <button
                    key={c}
                    onClick={() => setStyling({ strokeColor: c })}
                    className={`h-6 rounded-lg border transition-all ${
                      strokeColor === c ? 'ring-2 ring-emerald-500 ring-offset-1 scale-105' : 'border-slate-200 hover:scale-105'
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>

            {/* Background Color */}
            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1.5">
                Background Fill
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {BG_COLORS.map((c) => (
                  <button
                    key={c}
                    onClick={() => setStyling({ backgroundColor: c })}
                    className={`h-6 rounded-lg border flex items-center justify-center transition-all ${
                      backgroundColor === c ? 'ring-2 ring-emerald-500 ring-offset-1 scale-105' : 'border-slate-200 hover:scale-105'
                    }`}
                    style={{ backgroundColor: c === 'transparent' ? '#ffffff' : c }}
                    title={c === 'transparent' ? 'Transparent' : c}
                  >
                    {c === 'transparent' && <span className="text-[10px] text-slate-400">∅</span>}
                  </button>
                ))}
              </div>
            </div>

            {/* Fill Style */}
            {backgroundColor !== 'transparent' && (
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1.5">
                  Fill Pattern
                </label>
                <div className="grid grid-cols-3 gap-1">
                  {(['none', 'solid', 'hachure', 'zigzag', 'cross-hatch', 'dots'] as FillStyle[]).map(
                    (fs) => (
                      <button
                        key={fs}
                        onClick={() => setStyling({ fillStyle: fs })}
                        className={`py-1 px-1.5 rounded-lg border text-[10px] capitalize transition-all ${
                          fillStyle === fs
                            ? 'bg-emerald-50 border-emerald-400 text-emerald-700 font-medium'
                            : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {fs}
                      </button>
                    )
                  )}
                </div>
              </div>
            )}

            {/* Stroke Width */}
            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1.5">
                Stroke Width
              </label>
              <div className="grid grid-cols-4 gap-1">
                {[
                  { w: 1, label: 'Thin' },
                  { w: 2, label: 'Regular' },
                  { w: 4, label: 'Bold' },
                  { w: 6, label: 'Thick' },
                ].map((item) => (
                  <button
                    key={item.w}
                    onClick={() => setStyling({ strokeWidth: item.w })}
                    className={`py-1 rounded-lg border text-[10px] transition-all ${
                      strokeWidth === item.w
                        ? 'bg-emerald-50 border-emerald-400 text-emerald-700 font-medium'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Stroke Style */}
            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1.5">
                Border Style
              </label>
              <div className="grid grid-cols-3 gap-1">
                {(['solid', 'dashed', 'dotted'] as StrokeStyle[]).map((st) => (
                  <button
                    key={st}
                    onClick={() => setStyling({ strokeStyle: st })}
                    className={`py-1 rounded-lg border text-[10px] capitalize transition-all ${
                      strokeStyle === st
                        ? 'bg-emerald-50 border-emerald-400 text-emerald-700 font-medium'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {/* Roughness (Aesthetic) */}
            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1.5">
                Hand-Drawn Roughness
              </label>
              <div className="grid grid-cols-3 gap-1">
                {[
                  { r: 0, label: 'Architect' },
                  { r: 1, label: 'Sketch' },
                  { r: 2, label: 'Cartoon' },
                ].map((item) => (
                  <button
                    key={item.r}
                    onClick={() => setStyling({ roughness: item.r })}
                    className={`py-1 rounded-lg border text-[10px] transition-all ${
                      roughness === item.r
                        ? 'bg-emerald-50 border-emerald-400 text-emerald-700 font-medium'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Opacity */}
            <div>
              <div className="flex justify-between text-[11px] font-medium text-slate-500 mb-1">
                <span>Opacity</span>
                <span>{opacity}%</span>
              </div>
              <input
                type="range"
                min="10"
                max="100"
                step="5"
                value={opacity}
                onChange={(e) => setStyling({ opacity: Number(e.target.value) })}
                className="w-full accent-emerald-600 h-1.5 bg-slate-200 rounded-lg cursor-pointer"
              />
            </div>

            {/* Layering & Deletion Actions */}
            {hasSelection && (
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-1">
                <div className="flex gap-1">
                  <button
                    onClick={handleBringForward}
                    className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-lg"
                    title="Bring Forward"
                  >
                    <BringToFront className="w-4 h-4" />
                  </button>
                  <button
                    onClick={handleSendBackward}
                    className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-lg"
                    title="Send Backward"
                  >
                    <SendToBack className="w-4 h-4" />
                  </button>
                </div>

                <button
                  onClick={() => deleteElements(selectedElementIds, true)}
                  className="flex items-center gap-1 text-rose-600 hover:bg-rose-50 px-2 py-1 rounded-lg transition-colors font-medium text-[11px]"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete
                </button>
              </div>
            )}
          </div>
        </div>
      ) : (
        <button
          onClick={() => setIsOpen(true)}
          className="p-2.5 bg-white/95 backdrop-blur-md rounded-2xl shadow-panel border border-slate-200/80 text-slate-600 hover:text-slate-900 transition-all hover:bg-slate-50"
          title="Open element properties"
        >
          <SlidersHorizontal className="w-4 h-4 text-emerald-600" />
        </button>
      )}
    </aside>
  );
};
