import { create } from 'zustand';
import { ChatMessage } from '../types';

interface ChatState {
  isOpen: boolean;
  messages: ChatMessage[];
  unreadCount: number;
  setIsOpen: (isOpen: boolean) => void;
  toggleChat: () => void;
  setMessages: (messages: ChatMessage[]) => void;
  addMessage: (message: ChatMessage) => void;
  clearChat: () => void;
}

export const useChatStore = create<ChatState>((set, get) => ({
  isOpen: false,
  messages: [],
  unreadCount: 0,

  setIsOpen: (isOpen) =>
    set({
      isOpen,
      unreadCount: isOpen ? 0 : get().unreadCount,
    }),

  toggleChat: () => {
    const nextState = !get().isOpen;
    set({
      isOpen: nextState,
      unreadCount: nextState ? 0 : get().unreadCount,
    });
  },

  setMessages: (messages) => set({ messages }),

  addMessage: (message) =>
    set((state) => ({
      messages: [...state.messages, message],
      unreadCount: state.isOpen ? 0 : state.unreadCount + 1,
    })),

  clearChat: () =>
    set({
      messages: [],
      unreadCount: 0,
      isOpen: false,
    }),
}));
