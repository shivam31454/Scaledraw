import { Whiteboard, IWhiteboard } from '../models/Whiteboard.js';
import { getDBStatus } from '../config/db.js';
import { nanoid } from 'nanoid';

export interface MemoryWhiteboard {
  id: string;
  title: string;
  roomCode: string;
  ownerId: string;
  ownerName: string;
  visibility: 'public' | 'private';
  thumbnail?: string;
  elements: Map<string, any>;
  participants: Map<string, { userId: string; name: string; email: string; role: 'owner' | 'editor' | 'viewer'; joinedAt: string }>;
  version: number;
  lastSavedAt: number;
  isDirty: boolean;
  createdAt: string;
  updatedAt: string;
}

class RoomService {
  private activeRooms = new Map<string, MemoryWhiteboard>();
  private saveDebounceTimers = new Map<string, NodeJS.Timeout>();
  private memoryFallbackBoards = new Map<string, any>(); // When Mongo is not connected

  // Generate unique room code
  public generateRoomCode(): string {
    return `scali-${nanoid(7).toLowerCase()}`;
  }

  // Get or load whiteboard into active cache
  public async getWhiteboard(roomCodeOrId: string): Promise<MemoryWhiteboard | null> {
    // Check if in active memory
    let memoryBoard = Array.from(this.activeRooms.values()).find(
      (b) => b.roomCode === roomCodeOrId || b.id === roomCodeOrId
    );
    if (memoryBoard) {
      return memoryBoard;
    }

    // Try finding in DB
    const dbStatus = getDBStatus();
    if (dbStatus.connected) {
      try {
        const doc = await Whiteboard.findOne({
          $or: [{ roomCode: roomCodeOrId }, { _id: roomCodeOrId.match(/^[0-9a-fA-F]{24}$/) ? roomCodeOrId : undefined }],
        });

        if (doc) {
          return this.cacheDocument(doc);
        }
      } catch (err) {
        console.error('[RoomService] Error fetching from MongoDB:', err);
      }
    }

    // Try finding in memory fallback
    const fallback = Array.from(this.memoryFallbackBoards.values()).find(
      (b) => b.roomCode === roomCodeOrId || b.id === roomCodeOrId
    );
    if (fallback) {
      const elMap = new Map<string, any>();
      (fallback.elements || []).forEach((el: any) => elMap.set(el.id, el));
      const pMap = new Map<string, any>();
      (fallback.participants || []).forEach((p: any) => pMap.set(p.userId, p));

      const loaded: MemoryWhiteboard = {
        ...fallback,
        elements: elMap,
        participants: pMap,
        lastSavedAt: Date.now(),
        isDirty: false,
      };
      this.activeRooms.set(loaded.roomCode, loaded);
      return loaded;
    }

    return null;
  }

  // Cache a mongoose document in active memory
  private cacheDocument(doc: any): MemoryWhiteboard {
    const elMap = new Map<string, any>();
    if (Array.isArray(doc.elements)) {
      doc.elements.forEach((el: any) => {
        if (el && el.id && !el.isDeleted) {
          elMap.set(el.id, el);
        }
      });
    }

    const pMap = new Map<string, any>();
    if (Array.isArray(doc.participants)) {
      doc.participants.forEach((p: any) => {
        pMap.set(p.userId, {
          userId: p.userId,
          name: p.name,
          email: p.email,
          role: p.role,
          joinedAt: p.joinedAt?.toISOString() || new Date().toISOString(),
        });
      });
    }

    const memoryBoard: MemoryWhiteboard = {
      id: doc._id.toString(),
      title: doc.title,
      roomCode: doc.roomCode,
      ownerId: doc.ownerId,
      ownerName: doc.ownerName || 'Owner',
      visibility: doc.visibility,
      thumbnail: doc.thumbnail || '',
      elements: elMap,
      participants: pMap,
      version: doc.version || 1,
      lastSavedAt: Date.now(),
      isDirty: false,
      createdAt: doc.createdAt?.toISOString() || new Date().toISOString(),
      updatedAt: doc.updatedAt?.toISOString() || new Date().toISOString(),
    };

    this.activeRooms.set(memoryBoard.roomCode, memoryBoard);
    return memoryBoard;
  }

  // Create a new whiteboard
  public async createWhiteboard(params: {
    title?: string;
    ownerId: string;
    ownerName: string;
    ownerEmail: string;
    visibility?: 'public' | 'private';
  }): Promise<MemoryWhiteboard> {
    const roomCode = this.generateRoomCode();
    const title = params.title?.trim() || 'Untitled Whiteboard';
    const visibility = params.visibility || 'public';
    const now = new Date().toISOString();

    const initialOwnerParticipant = {
      userId: params.ownerId,
      name: params.ownerName,
      email: params.ownerEmail,
      role: 'owner' as const,
      joinedAt: now,
    };

    let id = nanoid(12);

    const dbStatus = getDBStatus();
    if (dbStatus.connected) {
      try {
        const doc = await Whiteboard.create({
          title,
          roomCode,
          ownerId: params.ownerId,
          ownerName: params.ownerName,
          visibility,
          elements: [],
          participants: [initialOwnerParticipant],
          version: 1,
        });
        id = doc._id.toString();
      } catch (err) {
        console.error('[RoomService] MongoDB create failed, using local storage:', err);
      }
    }

    const elementsMap = new Map<string, any>();
    const participantsMap = new Map<string, any>();
    participantsMap.set(params.ownerId, initialOwnerParticipant);

    const memoryBoard: MemoryWhiteboard = {
      id,
      title,
      roomCode,
      ownerId: params.ownerId,
      ownerName: params.ownerName,
      visibility,
      thumbnail: '',
      elements: elementsMap,
      participants: participantsMap,
      version: 1,
      lastSavedAt: Date.now(),
      isDirty: false,
      createdAt: now,
      updatedAt: now,
    };

    this.activeRooms.set(roomCode, memoryBoard);
    this.memoryFallbackBoards.set(roomCode, {
      ...memoryBoard,
      elements: [],
      participants: [initialOwnerParticipant],
    });

    return memoryBoard;
  }

  // List whiteboards for dashboard
  public async listUserWhiteboards(userId: string): Promise<any[]> {
    const results: any[] = [];
    const dbStatus = getDBStatus();

    if (dbStatus.connected) {
      try {
        const docs = await Whiteboard.find({
          $or: [{ ownerId: userId }, { 'participants.userId': userId }],
        }).sort({ updatedAt: -1 });

        return docs.map((d) => ({
          id: d._id.toString(),
          title: d.title,
          roomCode: d.roomCode,
          ownerId: d.ownerId,
          ownerName: d.ownerName,
          visibility: d.visibility,
          thumbnail: d.thumbnail,
          collaboratorCount: d.participants?.length || 1,
          createdAt: d.createdAt,
          updatedAt: d.updatedAt,
        }));
      } catch (err) {
        console.error('[RoomService] MongoDB list failed:', err);
      }
    }

    // Fallback in-memory boards
    for (const b of this.memoryFallbackBoards.values()) {
      const isOwner = b.ownerId === userId;
      const isParticipant = Array.isArray(b.participants)
        ? b.participants.some((p: any) => p.userId === userId)
        : false;

      if (isOwner || isParticipant) {
        results.push({
          id: b.id,
          title: b.title,
          roomCode: b.roomCode,
          ownerId: b.ownerId,
          ownerName: b.ownerName,
          visibility: b.visibility,
          thumbnail: b.thumbnail,
          collaboratorCount: b.participants?.length || 1,
          createdAt: b.createdAt,
          updatedAt: b.updatedAt,
        });
      }
    }

    return results;
  }

  // Update element in memory & schedule debounced save
  public upsertElement(roomCode: string, element: any): MemoryWhiteboard | null {
    const board = this.activeRooms.get(roomCode);
    if (!board) return null;

    board.elements.set(element.id, element);
    board.version += 1;
    board.isDirty = true;
    board.updatedAt = new Date().toISOString();

    this.scheduleDebouncedSave(roomCode);
    return board;
  }

  // Batch update elements
  public batchUpsertElements(roomCode: string, elements: any[]): MemoryWhiteboard | null {
    const board = this.activeRooms.get(roomCode);
    if (!board) return null;

    elements.forEach((el) => {
      board.elements.set(el.id, el);
    });
    board.version += 1;
    board.isDirty = true;
    board.updatedAt = new Date().toISOString();

    this.scheduleDebouncedSave(roomCode);
    return board;
  }

  // Delete element
  public deleteElement(roomCode: string, elementId: string): boolean {
    const board = this.activeRooms.get(roomCode);
    if (!board) return false;

    if (board.elements.has(elementId)) {
      board.elements.delete(elementId);
      board.version += 1;
      board.isDirty = true;
      board.updatedAt = new Date().toISOString();
      this.scheduleDebouncedSave(roomCode);
      return true;
    }
    return false;
  }

  // Add or update participant
  public addParticipant(
    roomCode: string,
    participant: { userId: string; name: string; email: string; role?: 'owner' | 'editor' | 'viewer' }
  ): MemoryWhiteboard | null {
    const board = this.activeRooms.get(roomCode);
    if (!board) return null;

    const existing = board.participants.get(participant.userId);
    const role = existing
      ? existing.role
      : participant.userId === board.ownerId
      ? 'owner'
      : participant.role || 'editor';

    board.participants.set(participant.userId, {
      userId: participant.userId,
      name: participant.name,
      email: participant.email,
      role,
      joinedAt: existing ? existing.joinedAt : new Date().toISOString(),
    });

    board.isDirty = true;
    this.scheduleDebouncedSave(roomCode);
    return board;
  }

  // Schedule auto-save debounced (3 seconds)
  public scheduleDebouncedSave(roomCode: string): void {
    if (this.saveDebounceTimers.has(roomCode)) {
      clearTimeout(this.saveDebounceTimers.get(roomCode)!);
    }

    const timer = setTimeout(async () => {
      await this.persistWhiteboard(roomCode);
      this.saveDebounceTimers.delete(roomCode);
    }, 2500);

    this.saveDebounceTimers.set(roomCode, timer);
  }

  // Persist to MongoDB / fallback store
  public async persistWhiteboard(roomCode: string): Promise<void> {
    const board = this.activeRooms.get(roomCode);
    if (!board || !board.isDirty) return;

    const elementsArr = Array.from(board.elements.values());
    const participantsArr = Array.from(board.participants.values());

    // Update in-memory fallback
    this.memoryFallbackBoards.set(roomCode, {
      ...board,
      elements: elementsArr,
      participants: participantsArr,
    });

    const dbStatus = getDBStatus();
    if (dbStatus.connected) {
      try {
        await Whiteboard.updateOne(
          { roomCode },
          {
            title: board.title,
            visibility: board.visibility,
            thumbnail: board.thumbnail,
            elements: elementsArr,
            participants: participantsArr,
            version: board.version,
            updatedAt: new Date(),
          }
        );
        board.isDirty = false;
        board.lastSavedAt = Date.now();
      } catch (err) {
        console.error(`[RoomService] Failed to auto-save room ${roomCode} to MongoDB:`, err);
      }
    } else {
      board.isDirty = false;
      board.lastSavedAt = Date.now();
    }
  }

  // Export board format for client
  public formatBoardForClient(board: MemoryWhiteboard, currentUserId: string): any {
    const userRole =
      board.ownerId === currentUserId
        ? 'owner'
        : board.participants.get(currentUserId)?.role || (board.visibility === 'public' ? 'editor' : 'viewer');

    return {
      id: board.id,
      title: board.title,
      roomCode: board.roomCode,
      ownerId: board.ownerId,
      ownerName: board.ownerName,
      visibility: board.visibility,
      thumbnail: board.thumbnail,
      elements: Array.from(board.elements.values()),
      participants: Array.from(board.participants.values()),
      currentUserRole: userRole,
      collaboratorCount: board.participants.size,
      version: board.version,
      createdAt: board.createdAt,
      updatedAt: board.updatedAt,
    };
  }
}

export const roomService = new RoomService();
