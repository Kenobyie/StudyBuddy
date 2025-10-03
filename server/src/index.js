import 'dotenv/config';
import express from 'express';
import http from 'http';
import cors from 'cors';
import { Server as SocketIOServer } from 'socket.io';
import path from 'path';
import { fileURLToPath } from 'url';
import authRouter from './routes/auth.js';
import forumRouter from './routes/forum.js';
import roomsRouter, { attachSocketHandlers } from './routes/rooms.js';
import timerRouter from './routes/timer.js';
import notificationsRouter from './routes/notifications.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const server = http.createServer(app);
const io = new SocketIOServer(server, {
  cors: {
    origin: '*',
  },
});

// Middleware
app.use(cors());
app.use(express.json());

// API routes
app.use('/api/auth', authRouter);
app.use('/api/forum', forumRouter);
app.use('/api/rooms', roomsRouter(io));
app.use('/api/timer', timerRouter);
app.use('/api/notifications', notificationsRouter);

// Static frontend
const publicDir = path.join(__dirname, '..', 'public');
app.use(express.static(publicDir));

app.get('*', (req, res) => {
  // Serve index.html for unknown routes under public
  res.sendFile(path.join(publicDir, 'index.html'));
});

// Socket handlers
attachSocketHandlers(io);

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Study Buddy server running on http://localhost:${PORT}`);
});
