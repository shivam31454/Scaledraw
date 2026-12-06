// Shared Types for Scalidraw Virtual Whiteboard

export type UserRole = 'owner' | 'editor' | 'viewer';
export type RoomVisibility = 'public' | 'private';

export interface UserSummary {
  id: string;
  name: string;
  email: string;
  avatar?: string;
}

export interface AuthResponse {
  user: UserSummary;
  token: string;
}

// Drawing & Canvas Elements
export type ElementType =
  | 'selection'
  | 'hand'
  | 'pencil'
  | 'rectangle'
  | 'circle'
  | 'diamond'
  | 'line'
  | 'arrow'
  | 'text'
  | 'image'
  | 'eraser';

export type FillStyle = 'solid' | 'hachure' | 'zigzag' | 'cross-hatch' | 'dots' | 'none';
export type StrokeStyle = 'solid' | 'dashed' | 'dotted';

export interface Point {
  x: number;
  y: number;
}

export interface CanvasElement {
  id: string;
  type: ElementType;
  x: number;
  y: number;
  width: number;
  height: number;
  points?: Point[]; // For pencil, lines, arrows
  strokeColor: string;
  backgroundColor: string;
  strokeWidth: number;
  strokeStyle?: StrokeStyle;
  fillStyle?: FillStyle;
  opacity: number;
  roughness?: number; // Rough.js roughness parameter (0 to 3)
  bowing?: number;    // Rough.js bowing
  text?: string;
  fontSize?: number;
  fontFamily?: string;
  textAlign?: 'left' | 'center' | 'right';
  rotation?: number; // in degrees
  imageUrl?: string;
  version: number;   // Incremented on modification for conflict resolution
  createdBy: string; // User ID
  updatedBy?: string;
  zIndex: number;
  isDeleted?: boolean;
}

export interface ParticipantInfo {
  userId: string;
  name: string;
  email: string;
  avatar?: string;
  role: UserRole;
  joinedAt: string;
  isOnline: boolean;
  color: string; // Unique hex color for cursor & avatar border
}

export interface CursorPosition {
  userId: string;
  userName: string;
  userColor: string;
  x: number;
  y: number;
  lastUpdated: number;
}

export interface WhiteboardMetadata {
  id: string;
  title: string;
  roomCode: string;
  ownerId: string;
  ownerName?: string;
  visibility: RoomVisibility;
  thumbnail?: string;
  collaboratorCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface WhiteboardDetail extends WhiteboardMetadata {
  elements: CanvasElement[];
  participants: ParticipantInfo[];
  currentUserRole: UserRole;
}

export interface ChatMessage {
  id: string;
  roomId: string;
  senderId: string;
  senderName: string;
  senderColor?: string;
  message: string;
  createdAt: string;
}

// Socket.io Client to Server Events
export interface ClientToServerEvents {
  'room:join': (payload: { roomCode: string; token?: string }, callback: (response: { success: boolean; error?: string; whiteboard?: WhiteboardDetail }) => void) => void;
  'room:leave': (payload: { roomCode: string }) => void;
  'element:create': (payload: { roomCode: string; element: CanvasElement }) => void;
  'element:update': (payload: { roomCode: string; element: CanvasElement }) => void;
  'element:delete': (payload: { roomCode: string; elementId: string }) => void;
  'elements:batch_update': (payload: { roomCode: string; elements: CanvasElement[] }) => void;
  'cursor:move': (payload: { roomCode: string; x: number; y: number }) => void;
  'chat:send': (payload: { roomCode: string; message: string }) => void;
  'room:permission_change': (payload: { roomCode: string; targetUserId: string; newRole: UserRole }) => void;
}

// Socket.io Server to Client Events
export interface ServerToClientEvents {
  'user:joined': (participant: ParticipantInfo) => void;
  'user:left': (payload: { userId: string }) => void;
  'presence:sync': (activeParticipants: ParticipantInfo[]) => void;
  'element:created': (element: CanvasElement) => void;
  'element:updated': (element: CanvasElement) => void;
  'element:deleted': (payload: { elementId: string }) => void;
  'elements:batch_updated': (elements: CanvasElement[]) => void;
  'cursor:moved': (cursor: CursorPosition) => void;
  'chat:message': (message: ChatMessage) => void;
  'room:permission_updated': (payload: { targetUserId: string; newRole: UserRole }) => void;
  'room:saved': (payload: { updatedAt: string }) => void;
  'error:notification': (payload: { message: string }) => void;
}
