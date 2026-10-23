import http from 'http';
import { Server } from 'socket.io';
import app from './app.js';
import { env } from './config/env.js';
import { connectPrisma, prisma } from './config/prisma.js';
import { setupSocket } from './socket/chat.socket.js';

const PORT = env.PORT || 5000;

const server = http.createServer(app);

// Initialize Socket.IO with CORS
const io = new Server(server, {
  cors: {
    origin: (origin, callback) => {
      // In development or local LAN testing, allow requests with no origin or any local dev origin
      callback(null, true);
    },
    methods: ['GET', 'POST'],
    credentials: true,
  },
  pingTimeout: 60000,
  pingInterval: 25000,
});

// Attach io to express app for use in REST controllers
app.set('io', io);

// Setup chat and notification sockets
setupSocket(io);

// Connect database and start server
async function startServer() {
  try {
    await connectPrisma();

    server.listen(PORT, () => {
      console.log(`[SkillSwap Server] Running on http://localhost:${PORT}`);
      console.log(`[SkillSwap Server] Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log(`[SkillSwap Server] College: ${process.env.COLLEGE_NAME || 'Apex Institute of Technology'}`);
    });
  } catch (error) {
    console.error('[SkillSwap Server] Failed to start:', error.message);
    process.exit(1);
  }
}

// Graceful shutdown
const gracefulShutdown = async (signal) => {
  console.log(`\n[SkillSwap Server] Received ${signal}. Gracefully shutting down...`);
  server.close(async () => {
    console.log('[SkillSwap Server] HTTP server closed.');
    await prisma.$disconnect();
    console.log('[SkillSwap Server] Database disconnected.');
    process.exit(0);
  });
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

startServer();

export { app, server, io };
