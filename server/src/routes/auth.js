import express from 'express';
import bcrypt from 'bcryptjs';
import { signToken, authRequired } from '../middleware/auth.js';
import { createUser, findUserByEmail, findUserById } from '../models/userRepo.js';

const router = express.Router();

router.post('/register', async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email and password are required' });
  }
  const existing = await findUserByEmail(email.toLowerCase());
  if (existing) return res.status(409).json({ error: 'Email already registered' });

  const hash = await bcrypt.hash(password, 10);
  const created = await createUser({ name, email, passwordHash: hash });
  const token = signToken({ id: created.user_id, name, email });
  return res.status(201).json({ token, user: { id: created.user_id, name, email } });
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Email and password are required' });
  const user = await findUserByEmail(email.toLowerCase());
  if (!user) return res.status(401).json({ error: 'Invalid credentials' });
  const ok = await bcrypt.compare(password, user.password_hash);
  if (!ok) return res.status(401).json({ error: 'Invalid credentials' });
  const token = signToken({ id: user.user_id, name: user.name, email: user.email });
  return res.json({ token, user: { id: user.user_id, name: user.name, email: user.email } });
});

router.get('/me', authRequired, async (req, res) => {
  const user = await findUserById(req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  return res.json({ id: user.user_id, name: user.name, email: user.email });
});

export default router;
