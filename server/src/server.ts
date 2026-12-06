import express from 'express';
import http from 'http';
import cors from 'cors';
import dotenv from 'dotenv';
import { Server } from 'socket.io';
import { connectDB, getDBStatus } from './config/db.js';
import authRoutes from './routes/auth.routes.js';
import whiteboardRoutes from './routes/whiteboard.routes.js';
import chatRoutes from './routes/chat.routes.js';
import { errorHandler } from './middleware/error.middleware.js';
import { setupSocketHandlers } from './socket/socket.handler.js';

dotenv.config();

const app = express();
app.set('trust proxy', 1);
const server = http.createServer(app);

const PORT = Number(process.env.PORT) || 5000;
const rawClientUrls = process.env.CLIENT_URL || '';
const allowedOrigins = rawClientUrls
  .split(',')
  .map((url) => url.trim().replace(/\/$/, ''))
  .filter(Boolean);

const corsOriginHandler = (
  origin: string | undefined,
  callback: (err: Error | null, allow?: boolean) => void
) => {
  // Allow non-browser clients (curl, health checks) or if wildcard / no restriction set
  if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes('*')) {
    return callback(null, true);
  }
  const normalizedOrigin = origin.replace(/\/$/, '');
  if (
    allowedOrigins.includes(normalizedOrigin) ||
    /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(normalizedOrigin) ||
    /^https:\/\/scal[ei]draw(?:-[a-z0-9-]+)*\.vercel\.app$/i.test(normalizedOrigin)
  ) {
    return callback(null, true);
  }
  return callback(new Error(`CORS blocked for origin: ${origin}`), false);
};

// Setup Socket.io
const io = new Server(server, {
  cors: {
    origin: corsOriginHandler,
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
    credentials: true,
  },
  maxHttpBufferSize: 1e7, // 10MB
});

// Middlewares
app.use(cors({
  origin: corsOriginHandler,
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Root status route for cloud deployment checks
app.get('/', (req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'Scalidraw Real-Time Engine',
    health: '/api/health',
  });
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  const db = getDBStatus();
  res.status(200).json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    service: 'Scalidraw Real-Time Engine',
    database: db.connected ? 'connected' : 'in-memory-fallback',
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/whiteboards', whiteboardRoutes);
app.use('/api/chat', chatRoutes);

// Global Error Handler
app.use(errorHandler);

// Setup Socket.io collaboration handlers
setupSocketHandlers(io);

// Start server
const startServer = async () => {
  await connectDB();

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`===============================================`);
    console.log(`🚀 Scalidraw Server running on port ${PORT}`);
    console.log(`🔗 API Base: http://localhost:${PORT}/api`);
    console.log(`⚡ WebSocket: ws://localhost:${PORT}`);
    console.log(`===============================================`);
  });
};

startServer();

// Handle graceful shutdown
process.on('SIGTERM', () => {
  console.log('[Server] SIGTERM received. Shutting down gracefully.');
  server.close(() => {
    console.log('[Server] HTTP and Socket server closed.');
    process.exit(0);
  });
});
