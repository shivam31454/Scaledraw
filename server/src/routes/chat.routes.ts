import { Router } from 'express';
import { getRoomMessages } from '../controllers/chat.controller.js';
import { optionalAuthenticateJWT } from '../middleware/auth.middleware.js';

const router = Router();

router.get('/:id/messages', optionalAuthenticateJWT, getRoomMessages);

export default router;
