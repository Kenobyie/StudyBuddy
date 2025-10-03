import { query } from './mysql.js';

export function splitContent(content = '') {
  const idx = content.indexOf('\n\n');
  if (idx === -1) return { title: content.trim(), body: '' };
  return { title: content.slice(0, idx).trim(), body: content.slice(idx + 2).trim() };
}

export function combineContent(title = '', body = '') {
  const t = (title || '').trim();
  const b = (body || '').trim();
  return b ? `${t}\n\n${b}` : t;
}

export async function createPost({ userId, title, body }) {
  const content = combineContent(title, body);
  const rows = await query('INSERT INTO forums (user_id, content) VALUES (?, ?)', [userId, content]);
  return { post_id: rows.insertId, user_id: userId, content };
}

export async function listPosts() {
  const rows = await query('SELECT post_id, user_id, content, created_at FROM forums ORDER BY created_at DESC');
  return rows.map(r => ({ ...r, ...splitContent(r.content) }));
}

export async function findPostById(id) {
  const rows = await query('SELECT post_id, user_id, content, created_at FROM forums WHERE post_id = ? LIMIT 1', [id]);
  const r = rows[0];
  if (!r) return null;
  return { ...r, ...splitContent(r.content) };
}
