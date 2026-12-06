import { Server, Socket } from 'socket.io';
import { verifyToken } from '../utils/jwt.js';
import { roomService } from '../services/room.service.js';
import { saveChatMessage } from '../controllers/chat.controller.js';
import { nanoid } from 'nanoid';

const USER_COLORS = [
  '#ef4444', // Red
  '#3b82f6', // Blue
  '#10b981', // Green
  '#f59e0b', // Amber
  '#8b5cf6', // Violet
  '#ec4899', // Pink
  '#06b6d4', // Cyan
  '#f97316', // Orange
  '#14b8a6', // Teal
  '#6366f1', // Indigo
];

interface SocketUser {
  userId: string;
  name: string;
  email: string;
  color: string;
  currentRoomCode?: string;
}

export const setupSocketHandlers = (io: Server) => {
  // Map of socketId to SocketUser
  const connectedUsers = new Map<string, SocketUser>();
  // Map of roomCode to Set of socketIds
  const roomSockets = new Map<string, Set<string>>();

  // Handshake authentication
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token || socket.handshake.headers?.authorization?.replace('Bearer ', '');

    if (token) {
      const payload = verifyToken(token);
      if (payload) {
        socket.data.user = {
          userId: payload.userId,
          name: payload.name,
          email: payload.email,
        };
        return next();
      }
    }

    // Allow guest connection with anonymous ID
    const guestId = 'guest-' + nanoid(6);
    socket.data.user = {
      userId: guestId,
      name: `Guest ${guestId.slice(-4)}`,
      email: `${guestId}@scalidraw.local`,
    };
    next();
  });

  io.on('connection', (socket: Socket) => {
    const user = socket.data.user;
    const randomColor = USER_COLORS[Math.floor(Math.random() * USER_COLORS.length)];

    const socketUserData: SocketUser = {
      userId: user.userId,
      name: user.name,
      email: user.email,
      color: randomColor,
    };
    connectedUsers.set(socket.id, socketUserData);

    // Join room event
    socket.on('room:join', async (payload: { roomCode: string; role?: 'owner' | 'editor' | 'viewer' }, callback?: (res: any) => void) => {
      try {
        const { roomCode, role: requestedRole } = payload;
        const board = await roomService.getWhiteboard(roomCode);

        if (!board) {
          if (callback) callback({ success: false, error: 'Whiteboard room not found' });
          return;
        }

        // Leave previous room if any
        if (socketUserData.currentRoomCode && socketUserData.currentRoomCode !== roomCode) {
          socket.leave(`room:${socketUserData.currentRoomCode}`);
          leaveRoomTracker(socketUserData.currentRoomCode, socket.id);
        }

        socketUserData.currentRoomCode = roomCode;
        socket.join(`room:${roomCode}`);

        // Track in roomSockets
        if (!roomSockets.has(roomCode)) {
          roomSockets.set(roomCode, new Set());
        }
        roomSockets.get(roomCode)!.add(socket.id);

        // Determine role: owner stays owner, else requestedRole (e.g. viewer from share link) or editor
        const existingParticipant = board.participants.get(socketUserData.userId);
        const resolvedRole = socketUserData.userId === board.ownerId
          ? 'owner'
          : existingParticipant
          ? existingParticipant.role
          : requestedRole === 'viewer'
          ? 'viewer'
          : 'editor';

        // Add or update whiteboard participants
        roomService.addParticipant(roomCode, {
          userId: socketUserData.userId,
          name: socketUserData.name,
          email: socketUserData.email,
          role: resolvedRole,
        });

        const clientBoard = roomService.formatBoardForClient(board, socketUserData.userId);

        // Notify room about the new participant
        socket.to(`room:${roomCode}`).emit('user:joined', {
          userId: socketUserData.userId,
          name: socketUserData.name,
          email: socketUserData.email,
          role: clientBoard.currentUserRole,
          color: socketUserData.color,
          isOnline: true,
          joinedAt: new Date().toISOString(),
        });

        // Broadcast current active presence roster to room
        await broadcastPresence(roomCode);

        if (callback) {
          callback({
            success: true,
            whiteboard: clientBoard,
            userColor: socketUserData.color,
            currentUserId: socketUserData.userId,
            currentUserRole: clientBoard.currentUserRole,
          });
        }
      } catch (err: any) {
        console.error('[Socket] room:join error:', err);
        if (callback) callback({ success: false, error: err.message || 'Failed to join room' });
      }
    });

    const canUserEdit = async (roomCode: string): Promise<boolean> => {
      const board = await roomService.getWhiteboard(roomCode);
      if (!board) return false;
      if (board.ownerId === socketUserData.userId) return true;
      const p = board.participants.get(socketUserData.userId);
      if (p) return p.role !== 'viewer';
      return true;
    };

    // Cursor move event (lightweight, volatile broadcast)
    socket.on('cursor:move', (payload: { roomCode: string; x: number; y: number }) => {
      const { roomCode, x, y } = payload;
      socket.to(`room:${roomCode}`).emit('cursor:moved', {
        userId: socketUserData.userId,
        userName: socketUserData.name,
        userColor: socketUserData.color,
        x,
        y,
        lastUpdated: Date.now(),
      });
    });

    // Element create
    socket.on('element:create', async (payload: { roomCode: string; element: any }) => {
      try {
        const { roomCode, element } = payload;
        if (!element || !element.id) return;
        if (!(await canUserEdit(roomCode))) {
          console.warn('[Socket] Blocked element:create from viewer:', socketUserData.userId);
          return;
        }

        // Ensure metadata
        element.createdBy = socketUserData.userId;
        element.version = element.version || 1;

        roomService.upsertElement(roomCode, element);
        socket.to(`room:${roomCode}`).emit('element:created', element);
      } catch (err) {
        console.error('[Socket] element:create error:', err);
      }
    });

    // Element update
    socket.on('element:update', async (payload: { roomCode: string; element: any }) => {
      try {
        const { roomCode, element } = payload;
        if (!element || !element.id) return;
        if (!(await canUserEdit(roomCode))) {
          console.warn('[Socket] Blocked element:update from viewer:', socketUserData.userId);
          return;
        }

        element.updatedBy = socketUserData.userId;
        element.version = (element.version || 0) + 1;

        roomService.upsertElement(roomCode, element);
        socket.to(`room:${roomCode}`).emit('element:updated', element);
      } catch (err) {
        console.error('[Socket] element:update error:', err);
      }
    });

    // Element delete
    socket.on('element:delete', async (payload: { roomCode: string; elementId: string }) => {
      try {
        const { roomCode, elementId } = payload;
        if (!(await canUserEdit(roomCode))) {
          console.warn('[Socket] Blocked element:delete from viewer:', socketUserData.userId);
          return;
        }
        const deleted = roomService.deleteElement(roomCode, elementId);
        if (deleted) {
          socket.to(`room:${roomCode}`).emit('element:deleted', { elementId });
        }
      } catch (err) {
        console.error('[Socket] element:delete error:', err);
      }
    });

    // Batch element update (multi-drag, resize group)
    socket.on('elements:batch_update', async (payload: { roomCode: string; elements: any[] }) => {
      try {
        const { roomCode, elements } = payload;
        if (!Array.isArray(elements) || elements.length === 0) return;
        if (!(await canUserEdit(roomCode))) {
          console.warn('[Socket] Blocked elements:batch_update from viewer:', socketUserData.userId);
          return;
        }

        elements.forEach((el) => {
          el.updatedBy = socketUserData.userId;
          el.version = (el.version || 0) + 1;
        });

        roomService.batchUpsertElements(roomCode, elements);
        socket.to(`room:${roomCode}`).emit('elements:batch_updated', elements);
      } catch (err) {
        console.error('[Socket] elements:batch_update error:', err);
      }
    });

    // Live chat message
    socket.on('chat:send', async (payload: { roomCode: string; message: string }) => {
      try {
        const { roomCode, message } = payload;
        if (!message || !message.trim()) return;

        const chatMsg = await saveChatMessage({
          roomId: roomCode,
          senderId: socketUserData.userId,
          senderName: socketUserData.name,
          senderColor: socketUserData.color,
          message: message.trim(),
        });

        io.to(`room:${roomCode}`).emit('chat:message', chatMsg);
      } catch (err) {
        console.error('[Socket] chat:send error:', err);
      }
    });

    // Room role / permission update
    socket.on('room:permission_change', async (payload: { roomCode: string; targetUserId: string; newRole: 'owner' | 'editor' | 'viewer' }) => {
      try {
        const board = await roomService.getWhiteboard(payload.roomCode);
        if (!board) return;

        // Check if user has permission to change roles:
        // Must be board owner or have role 'owner' in participants map
        const senderRole = board.participants.get(socketUserData.userId)?.role;
        const isOwner = board.ownerId === socketUserData.userId || senderRole === 'owner';

        if (!isOwner) {
          console.warn('[Socket] Non-owner tried to change permissions:', socketUserData.userId);
          return;
        }

        // Update the participant's role in the board data
        const participant = board.participants.get(payload.targetUserId);
        if (participant) {
          participant.role = payload.newRole;
          board.isDirty = true;
          roomService.scheduleDebouncedSave(payload.roomCode);
        }

        // Broadcast the role change to all clients in the room
        io.to(`room:${payload.roomCode}`).emit('room:permission_updated', {
          targetUserId: payload.targetUserId,
          newRole: payload.newRole,
        });

        // Re-broadcast presence so all clients get the updated roles
        broadcastPresence(payload.roomCode);
      } catch (err) {
        console.error('[Socket] room:permission_change error:', err);
      }
    });

    // Disconnect handler
    socket.on('disconnect', () => {
      const roomCode = socketUserData.currentRoomCode;
      if (roomCode) {
        leaveRoomTracker(roomCode, socket.id);
        socket.to(`room:${roomCode}`).emit('user:left', { userId: socketUserData.userId });
        broadcastPresence(roomCode);
      }
      connectedUsers.delete(socket.id);
    });
  });

  const leaveRoomTracker = (roomCode: string, socketId: string) => {
    const set = roomSockets.get(roomCode);
    if (set) {
      set.delete(socketId);
      if (set.size === 0) {
        roomSockets.delete(roomCode);
        // Persist immediately when room becomes inactive
        roomService.persistWhiteboard(roomCode);
      }
    }
  };

  const broadcastPresence = async (roomCode: string) => {
    const socketIds = roomSockets.get(roomCode);
    if (!socketIds) return;

    // Load the board to get the authoritative roles
    const board = await roomService.getWhiteboard(roomCode);

    const participants: any[] = [];
    const seenUserIds = new Set<string>();

    for (const sid of socketIds) {
      const u = connectedUsers.get(sid);
      if (u && !seenUserIds.has(u.userId)) {
        seenUserIds.add(u.userId);

        // Get the role from the board data (authoritative source)
        let role: string = 'editor';
        if (board) {
          if (board.ownerId === u.userId) {
            role = 'owner';
          } else {
            const boardParticipant = board.participants.get(u.userId);
            if (boardParticipant) {
              role = boardParticipant.role;
            }
          }
        }

        participants.push({
          userId: u.userId,
          name: u.name,
          email: u.email,
          color: u.color,
          role,
          isOnline: true,
        });
      }
    }

    io.to(`room:${roomCode}`).emit('presence:sync', participants);
  };
};
