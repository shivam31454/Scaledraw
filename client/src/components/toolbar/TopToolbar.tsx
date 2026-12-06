import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Share2,
  Download,
  MessageSquare,
  Users,
  Check,
  Loader2,
  Copy,
  FileImage,
  FileText,
  Eye,
} from 'lucide-react';
import { useWhiteboardStore } from '../../store/useWhiteboardStore';
import { usePresenceStore } from '../../store/usePresenceStore';
import { useChatStore } from '../../store/useChatStore';
import { exportToPNG, exportToPDF, copyCanvasToClipboard } from '../../utils/exportUtils';
import { api } from '../../services/api';

interface TopToolbarProps {
  onOpenShareModal: () => void;
  onOpenParticipantsModal: () => void;
}

export const TopToolbar: React.FC<TopToolbarProps> = ({
  onOpenShareModal,
  onOpenParticipantsModal,
}) => {
  const navigate = useNavigate();
  const { boardId, roomCode, title, setTitle, saveStatus, elements, currentUserRole } = useWhiteboardStore();
  const { participants } = usePresenceStore();
  const { toggleChat, unreadCount, isOpen: isChatOpen } = useChatStore();

  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [localTitle, setLocalTitle] = useState(title);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [copiedNotification, setCopiedNotification] = useState(false);

  const handleTitleSubmit = async () => {
    setIsEditingTitle(false);
    if (localTitle.trim() && localTitle !== title) {
      setTitle(localTitle.trim());
      if (boardId) {
        try {
          await api.patch(`/whiteboards/${boardId}`, { title: localTitle.trim() });
        } catch (err) {
          console.error('Failed to update title:', err);
        }
      }
    } else {
      setLocalTitle(title);
    }
  };

  const handleExportPNG = () => {
    exportToPNG(elements, `${title || 'scalidraw'}.png`);
    setShowExportMenu(false);
  };

  const handleExportPDF = () => {
    exportToPDF(elements, `${title || 'scalidraw'}.pdf`);
    setShowExportMenu(false);
  };

  const handleCopyImage = async () => {
    const success = await copyCanvasToClipboard(elements);
    if (success) {
      setCopiedNotification(true);
      setTimeout(() => setCopiedNotification(false), 2000);
    }
    setShowExportMenu(false);
  };

  return (
    <header className="absolute top-3 left-3 right-3 flex items-center justify-between z-30 pointer-events-none">
      {/* Left side: Back to dashboard & Title */}
      <div className="flex items-center gap-2 bg-white/95 backdrop-blur-md px-3 py-2 rounded-2xl shadow-panel border border-slate-200/80 pointer-events-auto">
        <button
          onClick={() => navigate('/dashboard')}
          className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-all"
          title="Back to Dashboard"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <div className="h-4 w-px bg-slate-200" />

        {isEditingTitle && currentUserRole !== 'viewer' ? (
          <input
            type="text"
            value={localTitle}
            onChange={(e) => setLocalTitle(e.target.value)}
            onBlur={handleTitleSubmit}
            onKeyDown={(e) => e.key === 'Enter' && handleTitleSubmit()}
            autoFocus
            className="text-sm font-semibold px-2 py-0.5 rounded-lg border border-brand-500 focus:outline-none bg-brand-50/50 w-44 sm:w-56"
          />
        ) : (
          <button
            onClick={() => {
              if (currentUserRole !== 'viewer') {
                setLocalTitle(title);
                setIsEditingTitle(true);
              }
            }}
            className={`text-sm font-semibold text-slate-800 px-2 py-1 rounded-lg transition-colors truncate max-w-[140px] sm:max-w-[200px] ${
              currentUserRole === 'viewer' ? 'cursor-default' : 'hover:bg-slate-100'
            }`}
            title={currentUserRole === 'viewer' ? title : 'Click to rename'}
          >
            {title || 'Untitled Whiteboard'}
          </button>
        )}

        {/* Viewer Role Indicator Badge */}
        {currentUserRole === 'viewer' && (
          <span className="flex items-center gap-1 bg-blue-50 text-blue-700 border border-blue-200 text-[11px] font-bold px-2 py-0.5 rounded-full shadow-xs">
            <Eye className="w-3 h-3" />
            <span>Viewer</span>
          </span>
        )}

        {/* Auto-save Status */}
        <div className="flex items-center text-xs text-slate-400 pl-1" title={`Room code: ${roomCode}`}>
          {saveStatus === 'saving' ? (
            <span className="flex items-center gap-1 text-amber-600">
              <Loader2 className="w-3 h-3 animate-spin" />
              <span className="hidden sm:inline">Saving...</span>
            </span>
          ) : (
            <span className="flex items-center gap-1 text-emerald-600">
              <Check className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Saved</span>
            </span>
          )}
        </div>
      </div>

      {/* Right side: Actions, Collab Avatars, Export, Chat */}
      <div className="flex items-center gap-2 pointer-events-auto">
        {/* Active Collaborators */}
        <button
          onClick={onOpenParticipantsModal}
          className="flex items-center gap-1.5 bg-white/95 backdrop-blur-md px-3 py-2 rounded-2xl shadow-panel border border-slate-200/80 hover:bg-slate-50 transition-all text-slate-700"
          title="Manage collaborators & permissions"
        >
          <div className="flex -space-x-2 overflow-hidden">
            {participants.slice(0, 3).map((p, i) => (
              <div
                key={p.userId || i}
                className="inline-block h-6 w-6 rounded-full ring-2 ring-white text-[10px] font-bold text-white flex items-center justify-center shadow-sm"
                style={{ backgroundColor: p.color || '#3b82f6' }}
                title={`${p.name} (${p.role})`}
              >
                {p.name.charAt(0).toUpperCase()}
              </div>
            ))}
          </div>
          <span className="text-xs font-semibold text-slate-600 flex items-center gap-1">
            <Users className="w-3.5 h-3.5" />
            {participants.length || 1}
          </span>
        </button>

        {/* Share Button */}
        <button
          onClick={onOpenShareModal}
          className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-xs px-3.5 py-2.5 rounded-2xl shadow-md transition-all active:scale-95"
        >
          <Share2 className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Share</span>
        </button>

        {/* Export Dropdown */}
        <div className="relative">
          <button
            onClick={() => setShowExportMenu(!showExportMenu)}
            className="flex items-center gap-1.5 bg-white/95 backdrop-blur-md px-3 py-2 rounded-2xl shadow-panel border border-slate-200/80 hover:bg-slate-50 transition-all text-slate-700 text-xs font-medium"
            title="Export whiteboard"
          >
            <Download className="w-4 h-4 text-slate-600" />
            <span className="hidden sm:inline">Export</span>
          </button>

          {showExportMenu && (
            <div className="absolute right-0 mt-2 w-48 bg-white rounded-2xl shadow-xl border border-slate-200 py-1.5 z-50 text-xs font-medium animate-in fade-in slide-in-from-top-2">
              <button
                onClick={handleExportPNG}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-slate-700 hover:bg-slate-100 transition-colors text-left"
              >
                <FileImage className="w-4 h-4 text-emerald-600" />
                Export as PNG image
              </button>
              <button
                onClick={handleExportPDF}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-slate-700 hover:bg-slate-100 transition-colors text-left"
              >
                <FileText className="w-4 h-4 text-rose-600" />
                Export as PDF document
              </button>
              <button
                onClick={handleCopyImage}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-slate-700 hover:bg-slate-100 transition-colors text-left"
              >
                <Copy className="w-4 h-4 text-blue-600" />
                Copy image to clipboard
              </button>
            </div>
          )}
        </div>

        {/* Live Chat Toggle */}
        <button
          onClick={toggleChat}
          className={`relative p-2.5 rounded-2xl shadow-panel border transition-all ${
            isChatOpen
              ? 'bg-slate-900 text-white border-slate-900'
              : 'bg-white/95 text-slate-700 border-slate-200/80 hover:bg-slate-50'
          }`}
          title="Toggle Room Chat"
        >
          <MessageSquare className="w-4 h-4" />
          {unreadCount > 0 && !isChatOpen && (
            <span className="absolute -top-1 -right-1 bg-rose-500 text-white text-[10px] font-bold px-1.5 py-0.2 rounded-full ring-2 ring-white animate-pulse">
              {unreadCount}
            </span>
          )}
        </button>
      </div>

      {copiedNotification && (
        <div className="fixed bottom-16 left-1/2 -translate-x-1/2 bg-slate-900 text-white text-xs px-4 py-2 rounded-xl shadow-lg animate-in fade-in z-50">
          Canvas image copied to clipboard!
        </div>
      )}
    </header>
  );
};
