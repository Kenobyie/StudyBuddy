import express from 'express';
import { authRequired } from '../middleware/auth.js';

const router = express.Router();

// Log a completed session (simplified - just return success)
router.post('/sessions', authRequired, (req, res) => {
  const { durationMinutes, type } = req.body; // type: 'focus' | 'break'
  if (!durationMinutes || durationMinutes <= 0) {
    return res.status(400).json({ error: 'durationMinutes must be > 0' });
  }
  // Since we're not storing sessions, just return success
  res.status(201).json({ ok: true, message: 'Session completed!' });
});

// Get my sessions (return empty array since we're not storing)
router.get('/sessions', authRequired, (req, res) => {
  res.json([]);
});

export default router;
