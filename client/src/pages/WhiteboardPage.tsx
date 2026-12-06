import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, ShieldAlert } from 'lucide-react';
import { getSocket } from '../socket/socketClient';
import { useWhiteboardStore } from '../store/useWhiteboardStore';
import { usePresenceStore } from '../store/usePresenceStore';
import { useChatStore } from '../store/useChatStore';
import { UserRole } from '../types';
import { TopToolbar } from '../components/toolbar/TopToolbar';
import { LeftToolbar } from '../components/toolbar/LeftToolbar';
import { RightToolbar } from '../components/toolbar/RightToolbar';
import { BottomToolbar } from '../components/toolbar/BottomToolbar';
import { WhiteboardCanvas } from '../components/editor/WhiteboardCanvas';
import { LiveCursors } from '../components/editor/LiveCursors';
import { ChatDrawer } from '../components/chat/ChatDrawer';
import { ShareModal } from '../components/common/ShareModal';
import { ParticipantsModal } from '../components/participants/ParticipantsModal';
import { api } from '../services/api';

export const WhiteboardPage: React.FC = () => {
  const { roomCode } = useParams<{ roomCode: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const {
    setBoardData,
    setCurrentUserRole,
    setCurrentUserId,
    currentUserRole,
    applyRemoteElementCreated,
    applyRemoteElementUpdated,
    applyRemoteElementDeleted,
    applyRemoteBatchUpdated,
    deleteElements,
    selectedElementIds,
    undo,
    redo,
    title,
    setActiveTool,
  } = useWhiteboardStore();

  const {
    setMyColor,
    setParticipants,
    addParticipant,
    removeParticipant,
    updateParticipantRole,
    updateCursor,
    clearPresence,
  } = usePresenceStore();

  const { addMessage, setMessages } = useChatStore();

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [isParticipantsModalOpen, setIsParticipantsModalOpen] = useState(false);
  const [roleToast, setRoleToast] = useState<string | null>(null);

  useEffect(() => {
    if (!roomCode) {
      navigate('/dashboard');
      return;
    }

    const socket = getSocket();

    // Fetch initial chat messages
    api
      .get(`/chat/${roomCode}/messages`)
      .then((res) => {
        setMessages(res.data.messages || []);
      })
      .catch((err) => {
        console.warn('Chat load warning:', err.message);
      });

    // Determine initial role from URL if present (e.g. ?role=viewer or ?role=editor)
    const roleParam = searchParams.get('role');
    const requestedRole: UserRole = roleParam === 'viewer' ? 'viewer' : 'editor';

    // Join room via socket
    socket.emit('room:join', { roomCode, role: requestedRole }, (response: any) => {
      if (response && response.success) {
        const resolvedRole = response.currentUserRole || response.whiteboard.currentUserRole || requestedRole;
        setBoardData({
          id: response.whiteboard.id,
          roomCode: response.whiteboard.roomCode,
          title: response.whiteboard.title,
          visibility: response.whiteboard.visibility,
          currentUserRole: resolvedRole,
          currentUserId: response.currentUserId,
          elements: response.whiteboard.elements || [],
        });
        if (response.currentUserId) {
          setCurrentUserId(response.currentUserId);
        }
        if (response.userColor) {
          setMyColor(response.userColor);
        }
        if (resolvedRole === 'viewer') {
          setActiveTool('hand');
        }
        setIsLoading(false);
      } else {
        setLoadError(response?.error || 'Failed to connect to whiteboard room.');
        setIsLoading(false);
      }
    });

    // Socket Event Listeners
    socket.on('user:joined', (participant) => {
      addParticipant(participant);
    });

    socket.on('user:left', ({ userId }) => {
      removeParticipant(userId);
    });

    socket.on('presence:sync', (participantsList) => {
      setParticipants(participantsList);
    });

    socket.on('cursor:moved', (cursorData) => {
      updateCursor(cursorData);
    });

    socket.on('element:created', (element) => {
      applyRemoteElementCreated(element);
    });

    socket.on('element:updated', (element) => {
      applyRemoteElementUpdated(element);
    });

    socket.on('element:deleted', ({ elementId }) => {
      applyRemoteElementDeleted(elementId);
    });

    socket.on('elements:batch_updated', (elements) => {
      applyRemoteBatchUpdated(elements);
    });

    socket.on('chat:message', (msg) => {
      addMessage(msg);
    });

    // Real-time permission changes from room owner / inviter
    socket.on('room:permission_updated', ({ targetUserId, newRole }: { targetUserId: string; newRole: UserRole }) => {
      updateParticipantRole(targetUserId, newRole);

      const state = useWhiteboardStore.getState();
      if (targetUserId === state.currentUserId) {
        setCurrentUserRole(newRole);
        if (newRole === 'viewer') {
          setActiveTool('hand');
          setRoleToast('Your permission was changed to Viewer (Read Only). Editing has been disabled.');
        } else if (newRole === 'editor') {
          setActiveTool('selection');
          setRoleToast('Your permission was updated to Editor. You can now draw and collaborate!');
        }
        setTimeout(() => setRoleToast(null), 5000);
      }
    });

    return () => {
      socket.off('user:joined');
      socket.off('user:left');
      socket.off('presence:sync');
      socket.off('cursor:moved');
      socket.off('element:created');
      socket.off('element:updated');
      socket.off('element:deleted');
      socket.off('elements:batch_updated');
      socket.off('chat:message');
      socket.off('room:permission_updated');
      clearPresence();
    };
  }, [roomCode]);

  // Global Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if user is typing in input or textarea
      if (
        document.activeElement?.tagName === 'INPUT' ||
        document.activeElement?.tagName === 'TEXTAREA'
      ) {
        return;
      }

      // If viewer, disable all editing shortcuts
      if (currentUserRole === 'viewer') {
        if (e.key === '2' || e.key === 'h' || e.key === 'H') {
          setActiveTool('hand');
        }
        return;
      }

      // Undo / Redo
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          redo();
        } else {
          undo();
        }
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
        return;
      }

      // Delete selected
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedElementIds.length > 0) {
          e.preventDefault();
          const socket = getSocket();
          selectedElementIds.forEach((id) => {
            socket.emit('element:delete', { roomCode, elementId: id });
          });
          deleteElements(selectedElementIds, true);
        }
        return;
      }

      // Tool shortcuts
      switch (e.key) {
        case '1':
        case 'v':
        case 'V':
          setActiveTool('selection');
          break;
        case '2':
        case 'h':
        case 'H':
          setActiveTool('hand');
          break;
        case '3':
        case 'r':
        case 'R':
          setActiveTool('rectangle');
          break;
        case '4':
        case 'd':
        case 'D':
          setActiveTool('diamond');
          break;
        case '5':
        case 'c':
        case 'C':
          setActiveTool('circle');
          break;
        case '6':
        case 'a':
        case 'A':
          setActiveTool('arrow');
          break;
        case '7':
        case 'l':
        case 'L':
          setActiveTool('line');
          break;
        case '8':
        case 'p':
        case 'P':
          setActiveTool('pencil');
          break;
        case '9':
        case 't':
        case 'T':
          setActiveTool('text');
          break;
        case 'e':
        case 'E':
          setActiveTool('eraser');
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedElementIds, undo, redo, deleteElements, setActiveTool, roomCode, currentUserRole]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#fdfbf7] flex flex-col items-center justify-center">
        <div className="w-12 h-12 rounded-3xl bg-emerald-600 flex items-center justify-center text-white shadow-xl animate-pulse mb-4">
          🎨
        </div>
        <p className="font-bold text-slate-800 text-sm">Joining Scalidraw room...</p>
        <p className="text-xs text-slate-400 mt-1 font-mono">#{roomCode}</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="min-h-screen bg-[#fdfbf7] flex flex-col items-center justify-center p-6 text-center">
        <div className="w-16 h-16 rounded-3xl bg-rose-50 text-rose-600 flex items-center justify-center text-2xl mb-4">
          ⚠️
        </div>
        <h2 className="text-xl font-bold text-slate-900 mb-2">Room Error</h2>
        <p className="text-xs text-slate-600 max-w-sm mb-6">{loadError}</p>
        <button
          onClick={() => navigate('/dashboard')}
          className="px-5 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md transition-all"
        >
          Return to Dashboard
        </button>
      </div>
    );
  }

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#fdfbf7] select-none">
      {/* Viewer Mode Banner */}
      {currentUserRole === 'viewer' && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-40 bg-blue-50/95 backdrop-blur-md border border-blue-200 text-blue-800 text-xs font-semibold px-4 py-1.5 rounded-full shadow-md flex items-center gap-2 pointer-events-auto animate-in fade-in slide-in-from-top-2">
          <Eye className="w-3.5 h-3.5 text-blue-600" />
          <span>View Only Mode — You have read-only access to this whiteboard.</span>
        </div>
      )}

      {/* Role Change Notification Toast */}
      {roleToast && (
        <div className="fixed top-20 right-6 z-50 bg-slate-900 text-white text-xs px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2.5 animate-in fade-in slide-in-from-top-3 max-w-sm">
          <ShieldAlert className="w-4 h-4 text-amber-400 flex-shrink-0" />
          <p className="font-medium">{roleToast}</p>
        </div>
      )}

      {/* Toolbars */}
      <TopToolbar
        onOpenShareModal={() => setIsShareModalOpen(true)}
        onOpenParticipantsModal={() => setIsParticipantsModalOpen(true)}
      />
      <LeftToolbar />
      <RightToolbar />
      <BottomToolbar />

      {/* Canvas */}
      <WhiteboardCanvas roomCode={roomCode || ''} />

      {/* Collaborator live cursors overlay */}
      <LiveCursors />

      {/* Integrated Live Chat Drawer */}
      <ChatDrawer roomCode={roomCode || ''} />

      {/* Modals */}
      <ShareModal
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        roomCode={roomCode || ''}
        title={title}
      />

      <ParticipantsModal
        isOpen={isParticipantsModalOpen}
        onClose={() => setIsParticipantsModalOpen(false)}
      />
    </div>
  );
};
