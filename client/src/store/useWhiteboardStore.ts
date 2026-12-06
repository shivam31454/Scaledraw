import { create } from 'zustand';
import { CanvasElement, ElementType, FillStyle, StrokeStyle, UserRole } from '../types';

interface HistoryAction {
  type: 'add' | 'update' | 'delete' | 'batch_update';
  before?: CanvasElement | CanvasElement[];
  after?: CanvasElement | CanvasElement[];
}

interface WhiteboardState {
  // Board metadata
  boardId: string | null;
  roomCode: string | null;
  title: string;
  visibility: 'public' | 'private';
  currentUserRole: UserRole;
  currentUserId: string | null;
  isOwner: boolean;
  saveStatus: 'saved' | 'saving' | 'unsaved';

  // Elements
  elements: CanvasElement[];
  selectedElementIds: string[];

  // Active Tool & Styling
  activeTool: ElementType;
  strokeColor: string;
  backgroundColor: string;
  strokeWidth: number;
  strokeStyle: StrokeStyle;
  fillStyle: FillStyle;
  opacity: number;
  roughness: number;
  fontSize: number;
  fontFamily: string;
  textAlign: 'left' | 'center' | 'right';

  // Viewport / Camera
  panX: number;
  panY: number;
  zoom: number;

  // History for Undo/Redo
  undoStack: HistoryAction[];
  redoStack: HistoryAction[];

  // Actions
  setBoardData: (data: {
    id: string;
    roomCode: string;
    title: string;
    visibility: 'public' | 'private';
    currentUserRole: UserRole;
    currentUserId?: string;
    elements: CanvasElement[];
  }) => void;
  setCurrentUserRole: (role: UserRole) => void;
  setCurrentUserId: (id: string) => void;
  setTitle: (title: string) => void;
  setSaveStatus: (status: 'saved' | 'saving' | 'unsaved') => void;
  setActiveTool: (tool: ElementType) => void;
  setSelectedElementIds: (ids: string[]) => void;
  setStyling: (styles: Partial<{
    strokeColor: string;
    backgroundColor: string;
    strokeWidth: number;
    strokeStyle: StrokeStyle;
    fillStyle: FillStyle;
    opacity: number;
    roughness: number;
    fontSize: number;
    fontFamily: string;
    textAlign: 'left' | 'center' | 'right';
  }>) => void;

  // Element CRUD
  addElement: (element: CanvasElement, recordHistory?: boolean) => void;
  updateElement: (element: CanvasElement, recordHistory?: boolean) => void;
  batchUpdateElements: (elements: CanvasElement[], recordHistory?: boolean) => void;
  deleteElements: (ids: string[], recordHistory?: boolean) => void;
  applyRemoteElementCreated: (element: CanvasElement) => void;
  applyRemoteElementUpdated: (element: CanvasElement) => void;
  applyRemoteElementDeleted: (id: string) => void;
  applyRemoteBatchUpdated: (elements: CanvasElement[]) => void;

  // Viewport controls
  setPan: (panX: number, panY: number) => void;
  setZoom: (zoom: number) => void;
  zoomIn: () => void;
  zoomOut: () => void;
  resetZoom: () => void;

  // Undo / Redo
  undo: () => CanvasElement | CanvasElement[] | null;
  redo: () => CanvasElement | CanvasElement[] | null;
  canUndo: () => boolean;
  canRedo: () => boolean;
}

export const useWhiteboardStore = create<WhiteboardState>((set, get) => ({
  boardId: null,
  roomCode: null,
  title: 'Untitled Whiteboard',
  visibility: 'public',
  currentUserRole: 'editor',
  currentUserId: null,
  isOwner: false,
  saveStatus: 'saved',

  elements: [],
  selectedElementIds: [],

  activeTool: 'selection',
  strokeColor: '#1e1e1e',
  backgroundColor: 'transparent',
  strokeWidth: 2,
  strokeStyle: 'solid',
  fillStyle: 'none',
  opacity: 100,
  roughness: 1,
  fontSize: 22,
  fontFamily: 'Caveat, cursive',
  textAlign: 'left',

  panX: 0,
  panY: 0,
  zoom: 1,

  undoStack: [],
  redoStack: [],

  setBoardData: (data) =>
    set({
      boardId: data.id,
      roomCode: data.roomCode,
      title: data.title,
      visibility: data.visibility,
      currentUserRole: data.currentUserRole,
      currentUserId: data.currentUserId || get().currentUserId,
      isOwner: data.currentUserRole === 'owner',
      elements: data.elements || [],
      undoStack: [],
      redoStack: [],
      selectedElementIds: [],
    }),

  setCurrentUserRole: (role) =>
    set({
      currentUserRole: role,
      isOwner: role === 'owner',
    }),

  setCurrentUserId: (id) =>
    set({
      currentUserId: id,
    }),

  setTitle: (title) => set({ title, saveStatus: 'unsaved' }),
  setSaveStatus: (saveStatus) => set({ saveStatus }),
  setActiveTool: (activeTool) => {
    set({ activeTool });
    if (activeTool !== 'selection') {
      set({ selectedElementIds: [] });
    }
  },
  setSelectedElementIds: (selectedElementIds) => set({ selectedElementIds }),

  setStyling: (styles) => {
    set(styles);
    const { selectedElementIds, elements, batchUpdateElements } = get();
    if (selectedElementIds.length > 0) {
      const updated = elements
        .filter((el) => selectedElementIds.includes(el.id))
        .map((el) => ({
          ...el,
          ...styles,
          version: (el.version || 0) + 1,
        }));
      batchUpdateElements(updated, true);
    }
  },

  addElement: (element, recordHistory = true) => {
    set((state) => {
      const newElements = [...state.elements, element];
      const newUndo = recordHistory
        ? [...state.undoStack, { type: 'add' as const, after: element }]
        : state.undoStack;
      return {
        elements: newElements,
        undoStack: newUndo,
        redoStack: recordHistory ? [] : state.redoStack,
        saveStatus: 'unsaved',
      };
    });
  },

  updateElement: (element, recordHistory = true) => {
    set((state) => {
      const existing = state.elements.find((el) => el.id === element.id);
      const newElements = state.elements.map((el) => (el.id === element.id ? element : el));
      const newUndo =
        recordHistory && existing
          ? [...state.undoStack, { type: 'update' as const, before: existing, after: element }]
          : state.undoStack;
      return {
        elements: newElements,
        undoStack: newUndo,
        redoStack: recordHistory ? [] : state.redoStack,
        saveStatus: 'unsaved',
      };
    });
  },

  batchUpdateElements: (updatedList, recordHistory = true) => {
    const map = new Map(updatedList.map((e) => [e.id, e]));
    set((state) => {
      const beforeList: CanvasElement[] = [];
      const newElements = state.elements.map((el) => {
        if (map.has(el.id)) {
          if (recordHistory) beforeList.push(el);
          return map.get(el.id)!;
        }
        return el;
      });

      const newUndo =
        recordHistory && beforeList.length > 0
          ? [...state.undoStack, { type: 'batch_update' as const, before: beforeList, after: updatedList }]
          : state.undoStack;

      return {
        elements: newElements,
        undoStack: newUndo,
        redoStack: recordHistory ? [] : state.redoStack,
        saveStatus: 'unsaved',
      };
    });
  },

  deleteElements: (ids, recordHistory = true) => {
    set((state) => {
      const toDelete = state.elements.filter((el) => ids.includes(el.id));
      const newElements = state.elements.filter((el) => !ids.includes(el.id));
      const newUndo =
        recordHistory && toDelete.length > 0
          ? [...state.undoStack, { type: 'delete' as const, before: toDelete }]
          : state.undoStack;

      return {
        elements: newElements,
        selectedElementIds: [],
        undoStack: newUndo,
        redoStack: recordHistory ? [] : state.redoStack,
        saveStatus: 'unsaved',
      };
    });
  },

  applyRemoteElementCreated: (element) => {
    set((state) => {
      if (state.elements.some((el) => el.id === element.id)) return state;
      return { elements: [...state.elements, element] };
    });
  },

  applyRemoteElementUpdated: (element) => {
    set((state) => ({
      elements: state.elements.map((el) => (el.id === element.id ? element : el)),
    }));
  },

  applyRemoteElementDeleted: (id) => {
    set((state) => ({
      elements: state.elements.filter((el) => el.id !== id),
      selectedElementIds: state.selectedElementIds.filter((selId) => selId !== id),
    }));
  },

  applyRemoteBatchUpdated: (updatedElements) => {
    const map = new Map(updatedElements.map((e) => [e.id, e]));
    set((state) => ({
      elements: state.elements.map((el) => (map.has(el.id) ? map.get(el.id)! : el)),
    }));
  },

  setPan: (panX, panY) => set({ panX, panY }),
  setZoom: (zoom) => set({ zoom: Math.min(Math.max(zoom, 0.1), 5) }),
  zoomIn: () => set((state) => ({ zoom: Math.min(state.zoom * 1.15, 5) })),
  zoomOut: () => set((state) => ({ zoom: Math.max(state.zoom / 1.15, 0.1) })),
  resetZoom: () => set({ zoom: 1, panX: 0, panY: 0 }),

  undo: () => {
    const { undoStack, redoStack, elements } = get();
    if (undoStack.length === 0) return null;

    const action = undoStack[undoStack.length - 1];
    const newUndo = undoStack.slice(0, -1);

    if (action.type === 'add' && action.after) {
      const added = action.after as CanvasElement;
      set({
        elements: elements.filter((el) => el.id !== added.id),
        undoStack: newUndo,
        redoStack: [...redoStack, action],
        saveStatus: 'unsaved',
      });
      return added;
    } else if (action.type === 'update' && action.before) {
      const before = action.before as CanvasElement;
      set({
        elements: elements.map((el) => (el.id === before.id ? before : el)),
        undoStack: newUndo,
        redoStack: [...redoStack, action],
        saveStatus: 'unsaved',
      });
      return before;
    } else if (action.type === 'delete' && action.before) {
      const restored = Array.isArray(action.before) ? action.before : [action.before];
      set({
        elements: [...elements, ...restored],
        undoStack: newUndo,
        redoStack: [...redoStack, action],
        saveStatus: 'unsaved',
      });
      return restored;
    } else if (action.type === 'batch_update' && action.before) {
      const beforeList = action.before as CanvasElement[];
      const map = new Map(beforeList.map((e) => [e.id, e]));
      set({
        elements: elements.map((el) => (map.has(el.id) ? map.get(el.id)! : el)),
        undoStack: newUndo,
        redoStack: [...redoStack, action],
        saveStatus: 'unsaved',
      });
      return beforeList;
    }

    return null;
  },

  redo: () => {
    const { undoStack, redoStack, elements } = get();
    if (redoStack.length === 0) return null;

    const action = redoStack[redoStack.length - 1];
    const newRedo = redoStack.slice(0, -1);

    if (action.type === 'add' && action.after) {
      const added = action.after as CanvasElement;
      set({
        elements: [...elements, added],
        undoStack: [...undoStack, action],
        redoStack: newRedo,
        saveStatus: 'unsaved',
      });
      return added;
    } else if (action.type === 'update' && action.after) {
      const after = action.after as CanvasElement;
      set({
        elements: elements.map((el) => (el.id === after.id ? after : el)),
        undoStack: [...undoStack, action],
        redoStack: newRedo,
        saveStatus: 'unsaved',
      });
      return after;
    } else if (action.type === 'delete' && action.before) {
      const deleted = Array.isArray(action.before) ? action.before : [action.before];
      const deletedIds = deleted.map((e) => e.id);
      set({
        elements: elements.filter((el) => !deletedIds.includes(el.id)),
        undoStack: [...undoStack, action],
        redoStack: newRedo,
        saveStatus: 'unsaved',
      });
      return deleted;
    } else if (action.type === 'batch_update' && action.after) {
      const afterList = action.after as CanvasElement[];
      const map = new Map(afterList.map((e) => [e.id, e]));
      set({
        elements: elements.map((el) => (map.has(el.id) ? map.get(el.id)! : el)),
        undoStack: [...undoStack, action],
        redoStack: newRedo,
        saveStatus: 'unsaved',
      });
      return afterList;
    }

    return null;
  },

  canUndo: () => get().undoStack.length > 0,
  canRedo: () => get().redoStack.length > 0,
}));
