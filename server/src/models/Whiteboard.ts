import mongoose, { Document, Schema } from 'mongoose';

export interface IParticipant {
  userId: string;
  name: string;
  email: string;
  role: 'owner' | 'editor' | 'viewer';
  joinedAt: Date;
}

export interface IWhiteboard extends Document {
  title: string;
  roomCode: string;
  ownerId: string;
  ownerName: string;
  visibility: 'public' | 'private';
  thumbnail?: string;
  elements: any[];
  participants: IParticipant[];
  version: number;
  createdAt: Date;
  updatedAt: Date;
}

const ParticipantSchema = new Schema<IParticipant>(
  {
    userId: { type: String, required: true },
    name: { type: String, required: true },
    email: { type: String, required: true },
    role: { type: String, enum: ['owner', 'editor', 'viewer'], default: 'editor' },
    joinedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const WhiteboardSchema = new Schema<IWhiteboard>(
  {
    title: { type: String, required: true, default: 'Untitled Whiteboard', trim: true },
    roomCode: { type: String, required: true, unique: true, index: true },
    ownerId: { type: String, required: true, index: true },
    ownerName: { type: String, required: true, default: 'User' },
    visibility: { type: String, enum: ['public', 'private'], default: 'public' },
    thumbnail: { type: String, default: '' },
    elements: { type: [Schema.Types.Mixed], default: [] } as any,
    participants: { type: [ParticipantSchema], default: [] },
    version: { type: Number, default: 1 },
  },
  {
    timestamps: true,
  }
);

export const Whiteboard = mongoose.model<IWhiteboard>('Whiteboard', WhiteboardSchema);
