import { Response, NextFunction } from 'express';
import { nanoid } from 'nanoid';
import { AuthenticatedRequest } from '../middleware/auth.middleware.js';
import { roomService } from '../services/room.service.js';
import {
  createWhiteboardSchema,
  updateWhiteboardSchema,
  updateParticipantRoleSchema,
} from '../validators/whiteboard.validator.js';
import { Whiteboard } from '../models/Whiteboard.js';
import { getDBStatus } from '../config/db.js';

export const createWhiteboard = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const validated = createWhiteboardSchema.parse(req.body);
    const userId = req.user?.userId || 'guest';
    const userName = req.user?.name || 'Anonymous User';
    const userEmail = req.user?.email || 'guest@scalidraw.local';

    const board = await roomService.createWhiteboard({
      title: validated.title,
      ownerId: userId,
      ownerName: userName,
      ownerEmail: userEmail,
      visibility: validated.visibility,
    });

    res.status(201).json({
      success: true,
      whiteboard: roomService.formatBoardForClient(board, userId),
    });
  } catch (error) {
    next(error);
  }
};

export const listWhiteboards = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Authentication required' });
      return;
    }

    const { tab, search, sortBy, order } = req.query as {
      tab?: string;
      search?: string;
      sortBy?: string;
      order?: string;
    };

    let boards = await roomService.listUserWhiteboards(userId);

    // Filter by tab
    if (tab === 'mine') {
      boards = boards.filter((b) => b.ownerId === userId);
    } else if (tab === 'shared') {
      boards = boards.filter((b) => b.ownerId !== userId);
    }

    // Search query
    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      boards = boards.filter((b) => b.title.toLowerCase().includes(q) || b.roomCode.toLowerCase().includes(q));
    }

    // Sort
    const sortField = sortBy || 'updatedAt';
    const sortOrder = order === 'asc' ? 1 : -1;
    boards.sort((a, b) => {
      const valA = new Date(a[sortField] || a.updatedAt).getTime();
      const valB = new Date(b[sortField] || b.updatedAt).getTime();
      return (valA - valB) * sortOrder;
    });

    res.status(200).json({
      success: true,
      whiteboards: boards,
    });
  } catch (error) {
    next(error);
  }
};

export const getWhiteboard = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = req.user?.userId || 'guest';

    const board = await roomService.getWhiteboard(id);
    if (!board) {
      res.status(404).json({ success: false, message: 'Whiteboard not found' });
      return;
    }

    // If private, ensure user is owner or participant
    if (board.visibility === 'private' && board.ownerId !== userId && !board.participants.has(userId)) {
      res.status(403).json({ success: false, message: 'This whiteboard is private. Access denied.' });
      return;
    }

    res.status(200).json({
      success: true,
      whiteboard: roomService.formatBoardForClient(board, userId),
    });
  } catch (error) {
    next(error);
  }
};

export const updateWhiteboard = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = req.user?.userId;
    const validated = updateWhiteboardSchema.parse(req.body);

    const board = await roomService.getWhiteboard(id);
    if (!board) {
      res.status(404).json({ success: false, message: 'Whiteboard not found' });
      return;
    }

    if (board.ownerId !== userId) {
      res.status(403).json({ success: false, message: 'Only the room owner can update whiteboard settings' });
      return;
    }

    if (validated.title !== undefined) board.title = validated.title;
    if (validated.visibility !== undefined) board.visibility = validated.visibility;
    if (validated.thumbnail !== undefined) board.thumbnail = validated.thumbnail;

    board.isDirty = true;
    board.updatedAt = new Date().toISOString();
    roomService.scheduleDebouncedSave(board.roomCode);

    res.status(200).json({
      success: true,
      whiteboard: roomService.formatBoardForClient(board, userId || ''),
    });
  } catch (error) {
    next(error);
  }
};

export const deleteWhiteboard = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = req.user?.userId;

    const board = await roomService.getWhiteboard(id);
    if (!board) {
      res.status(404).json({ success: false, message: 'Whiteboard not found' });
      return;
    }

    if (board.ownerId !== userId) {
      res.status(403).json({ success: false, message: 'Only the room owner can delete this whiteboard' });
      return;
    }

    const dbStatus = getDBStatus();
    if (dbStatus.connected) {
      await Whiteboard.deleteOne({ roomCode: board.roomCode });
    }

    res.status(200).json({ success: true, message: 'Whiteboard deleted successfully' });
  } catch (error) {
    next(error);
  }
};

export const joinRoom = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { roomCode } = req.params;
    const userId = req.user?.userId || 'guest-' + nanoid(6);
    const userName = req.user?.name || 'Guest User';
    const userEmail = req.user?.email || 'guest@scalidraw.local';

    const board = await roomService.getWhiteboard(roomCode);
    if (!board) {
      res.status(404).json({ success: false, message: 'Invalid room code. Whiteboard not found.' });
      return;
    }

    // Add to participants if not already
    roomService.addParticipant(board.roomCode, {
      userId,
      name: userName,
      email: userEmail,
      role: board.ownerId === userId ? 'owner' : 'editor',
    });

    res.status(200).json({
      success: true,
      whiteboard: roomService.formatBoardForClient(board, userId),
    });
  } catch (error) {
    next(error);
  }
};

export const updateParticipantRole = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id, userId: targetUserId } = req.params;
    const currentUserId = req.user?.userId;
    const { role } = updateParticipantRoleSchema.parse(req.body);

    const board = await roomService.getWhiteboard(id);
    if (!board) {
      res.status(404).json({ success: false, message: 'Whiteboard not found' });
      return;
    }

    if (board.ownerId !== currentUserId) {
      res.status(403).json({ success: false, message: 'Only the room owner can change participant permissions' });
      return;
    }

    const participant = board.participants.get(targetUserId);
    if (!participant) {
      res.status(404).json({ success: false, message: 'Participant not found in this room' });
      return;
    }

    participant.role = role;
    board.isDirty = true;
    roomService.scheduleDebouncedSave(board.roomCode);

    res.status(200).json({
      success: true,
      message: `Permission updated to ${role}`,
      participant,
    });
  } catch (error) {
    next(error);
  }
};
