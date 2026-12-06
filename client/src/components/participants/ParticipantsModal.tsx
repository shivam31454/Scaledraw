import React from 'react';
import { X, Users, Shield, Edit3, Eye } from 'lucide-react';
import { usePresenceStore } from '../../store/usePresenceStore';
import { useWhiteboardStore } from '../../store/useWhiteboardStore';
import { UserRole } from '../../types';
import { api } from '../../services/api';
import { getSocket } from '../../socket/socketClient';

interface ParticipantsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ParticipantsModal: React.FC<ParticipantsModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { participants, updateParticipantRole } = usePresenceStore();
  const { isOwner, boardId, roomCode } = useWhiteboardStore();

  if (!isOpen) return null;

  const handleRoleChange = async (userId: string, newRole: UserRole) => {
    if (!roomCode) return;
    try {
      // 1. Immediately emit via socket for instant real-time sync across all users in room
      const socket = getSocket();
      socket.emit('room:permission_change', { roomCode, targetUserId: userId, newRole });

      // 2. Update local state optimistically
      updateParticipantRole(userId, newRole);

      // 3. Persist to backend database via REST
      if (boardId) {
        api.patch(`/whiteboards/${boardId}/participants/${userId}`, { role: newRole }).catch((err) => {
          console.warn('REST participant update note:', err.message);
        });
      }
    } catch (err) {
      console.error('Failed to change role:', err);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-emerald-600" />
            <h3 className="font-bold text-slate-800 text-base">Participants</h3>
            <span className="bg-slate-100 text-slate-600 text-xs font-bold px-2 py-0.5 rounded-full">
              {participants.length}
            </span>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* List */}
        <div className="mt-4 space-y-2 max-h-72 overflow-y-auto">
          {participants.length === 0 ? (
            <p className="text-center text-xs text-slate-400 py-6">No participants connected.</p>
          ) : (
            participants.map((p) => (
              <div
                key={p.userId}
                className="flex items-center justify-between p-2.5 bg-slate-50 rounded-2xl border border-slate-100"
              >
                <div className="flex items-center gap-2.5">
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center font-bold text-white text-xs shadow-sm ring-2 ring-white"
                    style={{ backgroundColor: p.color || '#3b82f6' }}
                  >
                    {p.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold text-xs text-slate-800">{p.name}</span>
                      {p.role === 'owner' && (
                        <span className="bg-amber-100 text-amber-700 text-[10px] font-bold px-1.5 py-0.2 rounded-md">
                          Owner
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-slate-400">{p.email}</span>
                  </div>
                </div>

                {/* Role dropdown or badge */}
                <div>
                  {isOwner && p.role !== 'owner' ? (
                    <select
                      value={p.role}
                      onChange={(e) => handleRoleChange(p.userId, e.target.value as UserRole)}
                      className="text-xs bg-white border border-slate-200 rounded-xl px-2 py-1 text-slate-700 font-medium focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    >
                      <option value="editor">Editor</option>
                      <option value="viewer">Viewer</option>
                    </select>
                  ) : (
                    <span className="text-xs text-slate-500 font-medium capitalize px-2 py-1">
                      {p.role}
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
