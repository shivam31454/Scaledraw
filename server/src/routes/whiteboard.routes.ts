import { Router } from 'express';
import {
  createWhiteboard,
  listWhiteboards,
  getWhiteboard,
  updateWhiteboard,
  deleteWhiteboard,
  joinRoom,
  updateParticipantRole,
} from '../controllers/whiteboard.controller.js';
import { authenticateJWT, optionalAuthenticateJWT } from '../middleware/auth.middleware.js';

const router = Router();

router.post('/', authenticateJWT, createWhiteboard);
router.get('/', authenticateJWT, listWhiteboards);
router.get('/:id', optionalAuthenticateJWT, getWhiteboard);
router.patch('/:id', authenticateJWT, updateWhiteboard);
router.delete('/:id', authenticateJWT, deleteWhiteboard);
router.post('/join/:roomCode', optionalAuthenticateJWT, joinRoom);
router.patch('/:id/participants/:userId', authenticateJWT, updateParticipantRole);

export default router;
