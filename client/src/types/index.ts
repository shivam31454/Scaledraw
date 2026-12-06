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
export type UserRole = 'owner' | 'editor' | 'viewer';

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
  points?: Point[];
  strokeColor: string;
  backgroundColor: string;
  strokeWidth: number;
  strokeStyle: StrokeStyle;
  fillStyle: FillStyle;
  opacity: number;
  roughness: number;
  bowing?: number;
  text?: string;
  fontSize?: number;
  fontFamily?: string;
  textAlign?: 'left' | 'center' | 'right';
  rotation?: number;
  imageUrl?: string;
  version: number;
  createdBy: string;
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
  joinedAt?: string;
  isOnline: boolean;
  color: string;
}

export interface CursorPosition {
  userId: string;
  userName: string;
  userColor: string;
  x: number;
  y: number;
  lastUpdated: number;
}

export interface UserSummary {
  id: string;
  name: string;
  email: string;
  avatar?: string;
}

export interface WhiteboardMetadata {
  id: string;
  title: string;
  roomCode: string;
  ownerId: string;
  ownerName?: string;
  visibility: 'public' | 'private';
  thumbnail?: string;
  collaboratorCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface WhiteboardDetail extends WhiteboardMetadata {
  elements: CanvasElement[];
  participants: ParticipantInfo[];
  currentUserRole: UserRole;
  version: number;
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
