import { create } from 'zustand';
import { CursorPosition, ParticipantInfo } from '../types';

interface PresenceState {
  myColor: string;
  participants: ParticipantInfo[];
  cursors: Map<string, CursorPosition>;
  setMyColor: (color: string) => void;
  setParticipants: (participants: ParticipantInfo[]) => void;
  addParticipant: (participant: ParticipantInfo) => void;
  removeParticipant: (userId: string) => void;
  updateParticipantRole: (userId: string, newRole: string) => void;
  updateCursor: (cursor: CursorPosition) => void;
  removeCursor: (userId: string) => void;
  clearPresence: () => void;
}

export const usePresenceStore = create<PresenceState>((set) => ({
  myColor: '#3b82f6',
  participants: [],
  cursors: new Map(),

  setMyColor: (myColor) => set({ myColor }),

  setParticipants: (participants) => set({ participants }),

  addParticipant: (participant) =>
    set((state) => {
      const filtered = state.participants.filter((p) => p.userId !== participant.userId);
      return { participants: [...filtered, participant] };
    }),

  removeParticipant: (userId) =>
    set((state) => {
      const newCursors = new Map(state.cursors);
      newCursors.delete(userId);
      return {
        participants: state.participants.filter((p) => p.userId !== userId),
        cursors: newCursors,
      };
    }),

  updateParticipantRole: (userId, newRole) =>
    set((state) => ({
      participants: state.participants.map((p) =>
        p.userId === userId ? { ...p, role: newRole as any } : p
      ),
    })),

  updateCursor: (cursor) =>
    set((state) => {
      const newCursors = new Map(state.cursors);
      newCursors.set(cursor.userId, cursor);
      return { cursors: newCursors };
    }),

  removeCursor: (userId) =>
    set((state) => {
      const newCursors = new Map(state.cursors);
      newCursors.delete(userId);
      return { cursors: newCursors };
    }),

  clearPresence: () =>
    set({
      participants: [],
      cursors: new Map(),
    }),
}));
