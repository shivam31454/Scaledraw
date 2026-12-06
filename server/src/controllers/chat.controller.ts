import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.middleware.js';
import { ChatMessageModel } from '../models/ChatMessage.js';
import { getDBStatus } from '../config/db.js';

// In-memory fallback for chat messages
const memoryChatMessages = new Map<string, any[]>();

export const getRoomMessages = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params; // roomCode or whiteboard id
    const dbStatus = getDBStatus();

    if (dbStatus.connected) {
      const messages = await ChatMessageModel.find({ roomId: id })
        .sort({ createdAt: 1 })
        .limit(100);

      res.status(200).json({
        success: true,
        messages: messages.map((m) => ({
          id: m._id.toString(),
          roomId: m.roomId,
          senderId: m.senderId,
          senderName: m.senderName,
          senderColor: m.senderColor,
          message: m.message,
          createdAt: m.createdAt,
        })),
      });
      return;
    }

    const messages = memoryChatMessages.get(id) || [];
    res.status(200).json({
      success: true,
      messages,
    });
  } catch (error) {
    next(error);
  }
};

export const saveChatMessage = async (msg: {
  roomId: string;
  senderId: string;
  senderName: string;
  senderColor?: string;
  message: string;
}): Promise<any> => {
  const dbStatus = getDBStatus();
  const id = Date.now().toString();
  const newMsg = {
    ...msg,
    id,
    createdAt: new Date().toISOString(),
  };

  if (dbStatus.connected) {
    try {
      const saved = await ChatMessageModel.create(msg);
      return {
        id: saved._id.toString(),
        roomId: saved.roomId,
        senderId: saved.senderId,
        senderName: saved.senderName,
        senderColor: saved.senderColor,
        message: saved.message,
        createdAt: saved.createdAt.toISOString(),
      };
    } catch (err) {
      console.error('[ChatController] DB save failed, saving in memory:', err);
    }
  }

  const list = memoryChatMessages.get(msg.roomId) || [];
  list.push(newMsg);
  if (list.length > 200) list.shift();
  memoryChatMessages.set(msg.roomId, list);
  return newMsg;
};
