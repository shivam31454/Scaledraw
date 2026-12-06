import React, { useState } from 'react';
import { X, Copy, Check, Link, Hash, Globe, Shield, Edit3, Eye } from 'lucide-react';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  roomCode: string;
  title: string;
}

export const ShareModal: React.FC<ShareModalProps> = ({
  isOpen,
  onClose,
  roomCode,
  title,
}) => {
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [selectedRole, setSelectedRole] = useState<'editor' | 'viewer'>('editor');

  if (!isOpen) return null;

  const inviteUrl = `${window.location.origin}/whiteboard/${roomCode}?role=${selectedRole}`;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(inviteUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(roomCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div>
            <h3 className="font-bold text-slate-800 text-base">Share Whiteboard</h3>
            <p className="text-xs text-slate-500 mt-0.5">{title}</p>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          {/* Permission Selector */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2 flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-emerald-600" />
              Link Permission
            </label>
            <div className="grid grid-cols-2 gap-2 bg-slate-100/80 p-1 rounded-2xl border border-slate-200">
              <button
                type="button"
                onClick={() => setSelectedRole('editor')}
                className={`flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-semibold transition-all ${
                  selectedRole === 'editor'
                    ? 'bg-white text-emerald-700 shadow-sm border border-emerald-100'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                }`}
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Editor (Can Edit)</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedRole('viewer')}
                className={`flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-semibold transition-all ${
                  selectedRole === 'viewer'
                    ? 'bg-white text-blue-700 shadow-sm border border-blue-100'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Viewer (Read Only)</span>
              </button>
            </div>
            <p className="text-[11px] text-slate-500 mt-1.5 px-1">
              {selectedRole === 'editor'
                ? 'Anyone with this link will be able to draw, add elements, and collaborate in real-time.'
                : 'Anyone with this link will only be able to view the whiteboard in real-time without editing.'}
            </p>
          </div>

          {/* Share Link */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Link className="w-3.5 h-3.5 text-emerald-600" />
                Invitation Link
              </span>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                selectedRole === 'editor'
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-blue-50 text-blue-700 border border-blue-200'
              }`}>
                {selectedRole === 'editor' ? 'Editor Access' : 'Viewer Access'}
              </span>
            </label>
            <div className="flex items-center gap-2 bg-slate-50 p-1.5 rounded-2xl border border-slate-200">
              <input
                type="text"
                readOnly
                value={inviteUrl}
                className="flex-1 bg-transparent px-2 text-xs text-slate-600 outline-none select-all font-mono"
              />
              <button
                onClick={handleCopyLink}
                className="flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs px-3 py-1.5 rounded-xl font-medium transition-all shadow-sm active:scale-95"
              >
                {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedLink ? 'Copied' : 'Copy Link'}
              </button>
            </div>
          </div>

          {/* Room Code */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
              <Hash className="w-3.5 h-3.5 text-blue-600" />
              Unique Room Code
            </label>
            <div className="flex items-center justify-between bg-slate-50 p-3 rounded-2xl border border-slate-200">
              <span className="font-mono text-base font-bold text-slate-800 tracking-wider">
                {roomCode}
              </span>
              <button
                onClick={handleCopyCode}
                className="flex items-center gap-1 text-xs text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-100 border border-slate-200 px-3 py-1.5 rounded-xl font-medium transition-all"
              >
                {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedCode ? 'Copied' : 'Copy Code'}
              </button>
            </div>
          </div>

          <div className="bg-emerald-50/70 border border-emerald-100 rounded-2xl p-3 flex items-start gap-2 text-xs text-emerald-800">
            <Globe className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
            <p>
              Collaborator permissions can also be updated at any time from the Participants list.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
