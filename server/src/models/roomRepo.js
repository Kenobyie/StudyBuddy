import { query } from './mysql.js';
import { v4 as uuidv4 } from 'uuid';

export async function createRoom({ name, topic = 'General', maxMembers = 10, hostId }) {
  // Insert into study_rooms table with enhanced schema
  const result = await query(
    'INSERT INTO study_rooms (group_name, topic, max_members, host_id) VALUES (?, ?, ?, ?)',
    [name, topic, maxMembers, hostId]
  );
  
  const roomId = result.insertId;
  
  // Add the host as the first member
  await query('INSERT INTO room_members (room_id, user_id) VALUES (?, ?)', [roomId, hostId]);
  
  return {
    id: roomId,
    name,
    topic,
    maxMembers,
    hostId,
    members: [hostId],
    createdAt: new Date().toISOString(),
    messages: []
  };
}

export async function getRooms() {
  const rows = await query(`
    SELECT 
      sr.group_id as id, 
      sr.group_name as name, 
      sr.topic, 
      sr.max_members as maxMembers, 
      sr.host_id as hostId,
      sr.created_at as createdAt,
      COUNT(rm.user_id) as memberCount
    FROM study_rooms sr 
    LEFT JOIN room_members rm ON sr.group_id = rm.room_id 
    GROUP BY sr.group_id, sr.group_name, sr.topic, sr.max_members, sr.host_id, sr.created_at
    ORDER BY sr.created_at DESC
  `);
  
  return rows;
}

export async function getRoomById(roomId) {
  const roomRows = await query(`
    SELECT group_id as id, group_name as name, topic, max_members as maxMembers, 
           host_id as hostId, created_at as createdAt
    FROM study_rooms 
    WHERE group_id = ? LIMIT 1
  `, [roomId]);
  
  if (!roomRows[0]) return null;
  
  const room = roomRows[0];
  
  // Get members
  const memberRows = await query('SELECT user_id FROM room_members WHERE room_id = ?', [roomId]);
  room.members = memberRows.map(m => m.user_id);
  
  // Get recent messages
  const messageRows = await query(`
    SELECT message_id as id, user_id as userId, user_name as userName, 
           message_text as text, created_at as createdAt
    FROM room_messages 
    WHERE room_id = ? 
    ORDER BY created_at DESC 
    LIMIT 200
  `, [roomId]);
  room.messages = messageRows.reverse(); // Show oldest first
  
  return room;
}

export async function joinRoom(roomId, userId) {
  // Check if already a member
  const existing = await query('SELECT 1 FROM room_members WHERE room_id = ? AND user_id = ?', [roomId, userId]);
  if (existing.length > 0) {
    return { ok: true, alreadyMember: true };
  }
  
  // Check room capacity
  const room = await query('SELECT max_members FROM study_rooms WHERE group_id = ?', [roomId]);
  if (!room[0]) return { error: 'Room not found' };
  
  const memberCount = await query('SELECT COUNT(*) as count FROM room_members WHERE room_id = ?', [roomId]);
  if (memberCount[0].count >= room[0].max_members) {
    return { error: 'Room is full' };
  }
  
  // Join the room
  await query('INSERT INTO room_members (room_id, user_id) VALUES (?, ?)', [roomId, userId]);
  return { ok: true };
}

export async function getRoomsForUser(userId) {
  const rows = await query(`
    SELECT 
      sr.group_id as id, 
      sr.group_name as name, 
      sr.topic, 
      sr.max_members as maxMembers,
      sr.created_at as createdAt,
      COUNT(rm2.user_id) as memberCount
    FROM study_rooms sr 
    INNER JOIN room_members rm ON sr.group_id = rm.room_id 
    LEFT JOIN room_members rm2 ON sr.group_id = rm2.room_id
    WHERE rm.user_id = ?
    GROUP BY sr.group_id, sr.group_name, sr.topic, sr.max_members, sr.created_at
    ORDER BY rm.joined_at DESC
  `, [userId]);
  
  // Get last message for each room
  for (let room of rows) {
    const lastMsg = await query(`
      SELECT message_text as text, created_at as createdAt, user_name as userName
      FROM room_messages 
      WHERE room_id = ? 
      ORDER BY created_at DESC 
      LIMIT 1
    `, [room.id]);
    room.lastMessage = lastMsg[0] || null;
  }
  
  return rows;
}

export async function getRoomMessages(roomId, userId) {
  // Check if user is a member
  const isMember = await query('SELECT 1 FROM room_members WHERE room_id = ? AND user_id = ?', [roomId, userId]);
  if (!isMember.length) {
    return { error: 'Not a member' };
  }
  
  const messages = await query(`
    SELECT message_id as id, user_id as userId, user_name as userName, 
           message_text as text, created_at as createdAt
    FROM room_messages 
    WHERE room_id = ? 
    ORDER BY created_at DESC 
    LIMIT 200
  `, [roomId]);
  
  return messages.reverse(); // Show oldest first
}

export async function addMessage(roomId, userId, userName, text) {
  const messageId = uuidv4();
  
  await query(`
    INSERT INTO room_messages (message_id, room_id, user_id, user_name, message_text) 
    VALUES (?, ?, ?, ?, ?)
  `, [messageId, roomId, userId, userName, text]);
  
  return {
    id: messageId,
    userId,
    userName,
    text,
    createdAt: new Date().toISOString()
  };
}

export async function deleteRoom(roomId) {
  await query('DELETE FROM study_rooms WHERE group_id = ?', [roomId]);
}

export async function leaveRoom(roomId, userId) {
  // Verify membership
  const membership = await query(
    'SELECT 1 FROM room_members WHERE room_id = ? AND user_id = ?',
    [roomId, userId]
  );
  if (!membership.length) {
    return { ok: false, error: 'Not a member' };
  }

  // Fetch room host to determine whether we need to transfer ownership
  const roomRows = await query(
    'SELECT host_id FROM study_rooms WHERE group_id = ? LIMIT 1',
    [roomId]
  );
  if (!roomRows[0]) {
    return { ok: false, error: 'Room not found' };
  }
  const isHost = roomRows[0].host_id === userId;

  // Remove membership
  await query(
    'DELETE FROM room_members WHERE room_id = ? AND user_id = ?',
    [roomId, userId]
  );

  if (!isHost) {
    // Non-host leaving is straightforward
    return { ok: true };
  }

  // If host is leaving, either promote the earliest-joined remaining member
  // or delete the room if it becomes empty. FKs will cascade deletions to
  // room_members and room_messages per schema.
  const nextRows = await query(
    'SELECT user_id FROM room_members WHERE room_id = ? ORDER BY joined_at ASC LIMIT 1',
    [roomId]
  );

  if (nextRows[0]) {
    const newHostId = nextRows[0].user_id;
    await query('UPDATE study_rooms SET host_id = ? WHERE group_id = ?', [newHostId, roomId]);
    return { ok: true, newHostId };
  } else {
    await query('DELETE FROM study_rooms WHERE group_id = ?', [roomId]);
    return { ok: true, roomDeleted: true };
  }
}
