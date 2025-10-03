import { query } from './mysql.js';

// For now we only persist notification_content as free text + read flag to match your table
export async function addNotification(userId, type, data = {}) {
  const content = data && data.title ? `New ${type}: ${data.title}` : (data && data.message) ? data.message : `New ${type}`;
  await query('INSERT INTO notifications (user_id, notification_content, `read`) VALUES (?, ?, 0)', [userId, content]);
}

export async function listForUser(userId, limit = 20) {
  const rows = await query('SELECT notification_id, notification_content, `read`, date FROM notifications WHERE user_id = ? ORDER BY date DESC LIMIT ?', [userId, limit]);
  // Map to objects frontend can render (title/text compatibility)
  return rows.map(r => ({
    id: r.notification_id,
    title: 'Notification',
    text: r.notification_content,
    createdAt: r.date,
    read: !!r.read,
  }));
}

export async function countUnread(userId) {
  const rows = await query('SELECT COUNT(*) AS c FROM notifications WHERE user_id = ? AND `read` = 0', [userId]);
  return rows[0]?.c || 0;
}

export async function markAllRead(userId) {
  await query('UPDATE notifications SET `read` = 1 WHERE user_id = ? AND `read` = 0', [userId]);
}
