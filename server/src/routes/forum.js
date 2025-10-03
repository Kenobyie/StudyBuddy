import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import { authRequired } from '../middleware/auth.js';
import { addNotification } from '../models/notifications.js';
import { listPosts as dbListPosts, findPostById as dbFindPost, createPost as dbCreatePost } from '../models/forumRepo.js';
import { query } from '../models/mysql.js';

const router = express.Router();

// List posts with aggregates from MySQL
router.get('/posts', async (req, res) => {
  const base = await dbListPosts();

  const replyRows = await query('SELECT post_id, COUNT(*) AS c FROM forum_replies GROUP BY post_id');
  const scoreRows = await query('SELECT post_id, COALESCE(SUM(value),0) AS s FROM forum_votes GROUP BY post_id');
  const tagRows = await query("SELECT post_id, GROUP_CONCAT(tag ORDER BY tag SEPARATOR ',') AS tags FROM forum_tags GROUP BY post_id");

  const replyMap = Object.create(null);
  for (const r of replyRows) replyMap[r.post_id] = Number(r.c);
  const scoreMap = Object.create(null);
  for (const r of scoreRows) scoreMap[r.post_id] = Number(r.s);
  const tagMap = Object.create(null);
  for (const r of tagRows) tagMap[r.post_id] = (r.tags ? String(r.tags).split(',') : []);

  const posts = base.map(r => ({
    id: String(r.post_id),
    title: r.title,
    createdAt: r.created_at,
    authorId: r.user_id,
    tags: tagMap[r.post_id] || [],
    replyCount: replyMap[r.post_id] || 0,
    score: scoreMap[r.post_id] || 0,
  }));
  res.json(posts);
});

// Get single post: content and aggregated children from MySQL
router.get('/posts/:id', async (req, res) => {
  const id = Number(req.params.id);
  const post = await dbFindPost(id);
  if (!post) return res.status(404).json({ error: 'Post not found' });

  const replies = await query('SELECT id, user_id, content, created_at FROM forum_replies WHERE post_id = ? ORDER BY created_at ASC', [id]);
  const tags = await query('SELECT tag FROM forum_tags WHERE post_id = ? ORDER BY tag ASC', [id]);

  const result = {
    id: String(post.post_id),
    title: post.title,
    content: post.body,
    authorId: post.user_id,
    createdAt: post.created_at,
    tags: tags.map(t => t.tag),
    replies: replies.map(r => ({ id: r.id, userId: r.user_id, content: r.content, createdAt: r.created_at })),
  };
  res.json(result);
});

// Create post: store title+body in forums; store tags in forum_tags
router.post('/posts', authRequired, async (req, res) => {
  const { title, content, tags } = req.body;
  if (!title || !content) return res.status(400).json({ error: 'Title and content are required' });
  if (title.length < 5 || title.length > 100) {
    return res.status(400).json({ error: 'Title must be 5-100 characters' });
  }
  const created = await dbCreatePost({ userId: req.user.id, title, body: content });
  const row = await dbFindPost(created.post_id);

  const arr = Array.isArray(tags) ? tags : String(tags || '')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean)
    .slice(0, 10);
  if (arr.length) {
    const values = arr.map(t => [row.post_id, t]);
    const placeholders = values.map(() => '(?, ?)').join(',');
    await query(`INSERT INTO forum_tags (post_id, tag) VALUES ${placeholders}`, values.flat());
  }

  res.status(201).json({ id: String(row.post_id), title: row.title, content: row.body, authorId: row.user_id, createdAt: row.created_at, tags: arr, replies: [] });
});

// Reply: insert into forum_replies
router.post('/posts/:id/replies', authRequired, async (req, res) => {
  const { content } = req.body;
  if (!content) return res.status(400).json({ error: 'Content is required' });
  if (content.length > 2000) return res.status(400).json({ error: 'Reply too long' });
  const post = await dbFindPost(Number(req.params.id));
  if (!post) return res.status(404).json({ error: 'Post not found' });

  const id = uuidv4();
  await query('INSERT INTO forum_replies (id, post_id, user_id, content) VALUES (?, ?, ?, ?)', [id, post.post_id, req.user.id, content]);
  const reply = { id, userId: req.user.id, content, createdAt: new Date().toISOString() };

  if (post.user_id && post.user_id !== req.user.id) {
    await addNotification(post.user_id, 'reply', { title: post.title });
  }
  res.status(201).json(reply);
});

// Vote on post using MySQL upsert
router.post('/posts/:id/vote', authRequired, async (req, res) => {
  const { direction } = req.body;
  const post = await dbFindPost(Number(req.params.id));
  if (!post) return res.status(404).json({ error: 'Post not found' });

  if (direction === 'up') {
    await query('INSERT INTO forum_votes (post_id, user_id, value) VALUES (?, ?, 1) ON DUPLICATE KEY UPDATE value = VALUES(value)', [post.post_id, req.user.id]);
  } else if (direction === 'down') {
    await query('INSERT INTO forum_votes (post_id, user_id, value) VALUES (?, ?, -1) ON DUPLICATE KEY UPDATE value = VALUES(value)', [post.post_id, req.user.id]);
  } else if (direction === 'clear') {
    await query('DELETE FROM forum_votes WHERE post_id = ? AND user_id = ?', [post.post_id, req.user.id]);
  } else {
    return res.status(400).json({ error: 'Invalid direction' });
  }

  const rows = await query('SELECT COALESCE(SUM(value),0) AS s FROM forum_votes WHERE post_id = ?', [post.post_id]);
  const score = Number(rows[0]?.s || 0);
  res.json({ ok: true, score });
});

export default router;
