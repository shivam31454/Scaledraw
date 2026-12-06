import React, { useRef } from 'react';
import {
  MousePointer,
  Hand,
  Square,
  Diamond,
  Circle,
  ArrowRight,
  Minus,
  Pencil,
  Type,
  Image as ImageIcon,
  Eraser,
} from 'lucide-react';
import { useWhiteboardStore } from '../../store/useWhiteboardStore';
import { ElementType } from '../../types';

interface ToolItem {
  id: ElementType;
  label: string;
  icon: React.ReactNode;
  shortcut: string;
}

export const LeftToolbar: React.FC = () => {
  const { activeTool, setActiveTool, addElement, currentUserRole } = useWhiteboardStore();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isViewer = currentUserRole === 'viewer';

  const tools: ToolItem[] = [
    { id: 'selection', label: 'Selection', icon: <MousePointer className="w-4 h-4" />, shortcut: '1' },
    { id: 'hand', label: 'Hand (Pan)', icon: <Hand className="w-4 h-4" />, shortcut: '2' },
    { id: 'rectangle', label: 'Rectangle', icon: <Square className="w-4 h-4" />, shortcut: '3' },
    { id: 'diamond', label: 'Diamond', icon: <Diamond className="w-4 h-4" />, shortcut: '4' },
    { id: 'circle', label: 'Circle', icon: <Circle className="w-4 h-4" />, shortcut: '5' },
    { id: 'arrow', label: 'Arrow', icon: <ArrowRight className="w-4 h-4" />, shortcut: '6' },
    { id: 'line', label: 'Line', icon: <Minus className="w-4 h-4" />, shortcut: '7' },
    { id: 'pencil', label: 'Draw (Pencil)', icon: <Pencil className="w-4 h-4" />, shortcut: '8' },
    { id: 'text', label: 'Text', icon: <Type className="w-4 h-4" />, shortcut: '9' },
    { id: 'image', label: 'Insert Image', icon: <ImageIcon className="w-4 h-4" />, shortcut: '0' },
    { id: 'eraser', label: 'Eraser', icon: <Eraser className="w-4 h-4" />, shortcut: 'E' },
  ];

  const handleToolClick = (toolId: ElementType) => {
    if (isViewer) {
      if (toolId === 'hand' || toolId === 'selection') {
        setActiveTool(toolId);
      }
      return;
    }
    if (toolId === 'image') {
      fileInputRef.current?.click();
    } else {
      setActiveTool(toolId);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Please select an image file (PNG, JPG, SVG, WebP)');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      const img = new Image();
      img.onload = () => {
        // Compute scaled dimension
        const maxWidth = 400;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const width = img.width * scale;
        const height = img.height * scale;

        addElement({
          id: `img-${Date.now()}`,
          type: 'image',
          x: window.innerWidth / 2 - width / 2,
          y: window.innerHeight / 2 - height / 2,
          width,
          height,
          imageUrl: dataUrl,
          strokeColor: '#1e1e1e',
          backgroundColor: 'transparent',
          strokeWidth: 1,
          strokeStyle: 'solid',
          fillStyle: 'none',
          opacity: 100,
          roughness: 0,
          version: 1,
          createdBy: 'local',
          zIndex: Date.now(),
        });
        setActiveTool('selection');
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);

    // Reset input
    e.target.value = '';
  };

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleImageUpload}
        className="hidden"
      />
      <aside className="absolute top-16 left-3 z-30 pointer-events-auto">
        <div className="flex flex-col gap-1 bg-white/95 backdrop-blur-md p-1.5 rounded-2xl shadow-panel border border-slate-200/80">
          {tools.map((tool) => {
            const isActive = activeTool === tool.id;
            const isEditingTool = tool.id !== 'selection' && tool.id !== 'hand';
            const isDisabled = isViewer && isEditingTool;

            return (
              <button
                key={tool.id}
                onClick={() => handleToolClick(tool.id)}
                disabled={isDisabled}
                className={`group relative p-2.5 rounded-xl transition-all ${
                  isDisabled
                    ? 'opacity-30 cursor-not-allowed text-slate-400'
                    : isActive
                    ? 'bg-emerald-50 text-emerald-600 shadow-sm border border-emerald-200/70 font-semibold'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
                }`}
                title={isDisabled ? `${tool.label} (Viewer cannot edit)` : `${tool.label} (${tool.shortcut})`}
              >
                {tool.icon}
                {/* Tooltip */}
                <span className="absolute left-full ml-3 px-2 py-1 bg-slate-900 text-white text-[11px] font-medium rounded-lg opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity whitespace-nowrap shadow-lg z-50">
                  {isDisabled ? `${tool.label} (Disabled in Viewer mode)` : tool.label}{' '}
                  {!isDisabled && <kbd className="ml-1 text-slate-400 font-mono text-[10px]">{tool.shortcut}</kbd>}
                </span>
              </button>
            );
          })}
        </div>
      </aside>
    </>
  );
};
