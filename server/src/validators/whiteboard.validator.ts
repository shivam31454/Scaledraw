import { z } from 'zod';

export const createWhiteboardSchema = z.object({
  title: z.string().min(1, 'Title is required').max(100).optional(),
  visibility: z.enum(['public', 'private']).optional(),
});

export const updateWhiteboardSchema = z.object({
  title: z.string().min(1).max(100).optional(),
  visibility: z.enum(['public', 'private']).optional(),
  thumbnail: z.string().optional(),
});

export const updateParticipantRoleSchema = z.object({
  role: z.enum(['owner', 'editor', 'viewer']),
});
