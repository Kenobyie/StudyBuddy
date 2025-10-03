import { query } from './mysql.js';

export async function createUser({ name, email, passwordHash }) {
  const sql = 'INSERT INTO user (name, email, password) VALUES (?, ?, ?)';
  const rows = await query(sql, [name, email, passwordHash]);
  return { user_id: rows.insertId, name, email };
}

export async function findUserByEmail(email) {
  const rows = await query('SELECT user_id, name, email, password AS password_hash FROM user WHERE email = ? LIMIT 1', [email]);
  return rows[0] || null;
}

export async function findUserById(id) {
  const rows = await query('SELECT user_id, name, email FROM user WHERE user_id = ? LIMIT 1', [id]);
  return rows[0] || null;
}
