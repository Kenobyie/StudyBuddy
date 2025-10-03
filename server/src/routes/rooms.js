import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import { authRequired } from '../middleware/auth.js';
import { 
  createRoom, 
  getRooms, 
  getRoomById, 
  joinRoom, 
  getRoomsForUser, 
  getRoomMessages, 
  addMessage,
  leaveRoom
} from '../models/roomRepo.js';

const routerFactory = (io) => {
  const router = express.Router();

  // List rooms
  router.get('/', async (req, res) => {
    try {
      const rooms = await getRooms();
      res.json(rooms);
    } catch (error) {
      console.error('Error getting rooms:', error);
      res.status(500).json({ error: 'Failed to get rooms' });
    }
  });

  // List rooms joined by current user
  router.get('/mine', authRequired, async (req, res) => {
    try {
      const rooms = await getRoomsForUser(req.user.id);
      res.json(rooms);
    } catch (error) {
      console.error('Error getting user rooms:', error);
      res.status(500).json({ error: 'Failed to get user rooms' });
    }
  });

  // Get messages for a room (must be a member)
  router.get('/:id/messages', authRequired, async (req, res) => {
    try {
      const result = await getRoomMessages(req.params.id, req.user.id);
      if (result.error) {
        return res.status(result.error === 'Not a member' ? 403 : 404).json({ error: result.error });
      }
      res.json(result);
    } catch (error) {
      console.error('Error getting room messages:', error);
      res.status(500).json({ error: 'Failed to get messages' });
    }
  });

  // Create room
  router.post('/', authRequired, async (req, res) => {
    try {
      const { name, topic, maxMembers = 10 } = req.body;
      if (!name || name.length < 3 || name.length > 50) {
        return res.status(400).json({ error: 'Room name must be 3-50 chars' });
      }
      
      const room = await createRoom({
        name,
        topic: topic || 'General',
        maxMembers: Math.max(2, Math.min(Number(maxMembers) || 10, 100)),
        hostId: req.user.id
      });
      
      res.status(201).json(room);
    } catch (error) {
      console.error('Error creating room:', error);
      res.status(500).json({ error: 'Failed to create room' });
    }
  });

  // Join room
  router.post('/:id/join', authRequired, async (req, res) => {
    try {
      const result = await joinRoom(req.params.id, req.user.id);
      if (result.error) {
        const status = result.error === 'Room not found' ? 404 : 400;
        return res.status(status).json({ error: result.error });
      }
      res.json(result);
    } catch (error) {
      console.error('Error joining room:', error);
      res.status(500).json({ error: 'Failed to join room' });
    }
  });

  // Leave room
  router.delete('/:id/leave', authRequired, async (req, res) => {
    try {
      const result = await leaveRoom(req.params.id, req.user.id);
      if (result?.ok) return res.json(result);
      const msg = result?.error || 'Failed to leave room';
      const status = msg === 'Room not found' ? 404 : msg === 'Not a member' ? 403 : 400;
      return res.status(status).json({ error: msg });
    } catch (error) {
      console.error('Error leaving room:', error);
      res.status(500).json({ error: 'Failed to leave room' });
    }
  });

  return router;
};

export function attachSocketHandlers(io) {
  io.on('connection', (socket) => {
    let currentRoomId = null;
    let currentUser = null;

    socket.on('auth', (user) => {
      currentUser = user; // { id, name }
    });

    socket.on('room:join', (roomId) => {
      if (currentRoomId) socket.leave(currentRoomId);
      currentRoomId = roomId;
      socket.join(roomId);
    });

    socket.on('room:message', async ({ roomId, text }) => {
      if (!roomId || !text || !currentUser) return;
      try {
        const msg = await addMessage(roomId, currentUser.id, currentUser.name, text);
        io.to(roomId).emit('room:message', msg);
      } catch (error) {
        console.error('Error sending message:', error);
      }
    });

    socket.on('disconnect', () => {
      // nothing for now
    });
  });
}

export default routerFactory;
