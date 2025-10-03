import express from 'express';
import { authRequired } from '../middleware/auth.js';
import { countUnread, listForUser, markAllRead } from '../models/notifications.js';

const router = express.Router();

// GET /api/notifications/count
router.get('/count', authRequired, (req, res) => {
  const count = countUnread(req.user.id);
  res.json({ count });
});

// GET /api/notifications
router.get('/', authRequired, (req, res) => {
  const items = listForUser(req.user.id, Number(req.query.limit) || 20);
  res.json(items);
});

// POST /api/notifications/mark-read
router.post('/mark-read', authRequired, (req, res) => {
  markAllRead(req.user.id);
  res.json({ ok: true });
});

export default router;
