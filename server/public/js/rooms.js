let socket = null;
let currentRoomId = null;
let currentUser = null;
let myRooms = [];

async function ensureMe() {
  if (!API.token) return null;
  const res = await fetch('/api/auth/me', { headers: API.headers() });
  if (!res.ok) return null;
  return res.json();
}

function renderMyRooms(filter = '') {
  const list = document.getElementById('my-rooms');
  list.innerHTML = '';
  const q = filter.toLowerCase();
  for (const r of myRooms.filter(r => r.name.toLowerCase().includes(q) || (r.topic||'').toLowerCase().includes(q))) {
    const item = document.createElement('div');
    item.className = 'room-item';
    item.dataset.id = r.id;
    item.innerHTML = `
      <div>
        <div class="name">${r.name}</div>
        <div class="meta">${r.topic || 'General'} • ${r.memberCount}/${r.maxMembers}</div>
        ${r.lastMessage ? `<div class="meta">${r.lastMessage.userName || 'Someone'}: ${r.lastMessage.text.slice(0,40)}</div>` : ''}
      </div>
      <button class="nes-btn">Open</button>
    `;
    item.addEventListener('click', () => openRoom(r.id, r.name));
    list.appendChild(item);
  }
  if (!list.children.length) {
    const p = document.createElement('p');
    p.textContent = 'You have not joined any rooms yet.';
    list.appendChild(p);
  }
}

async function loadMyRooms() {
  if (!API.token) return;
  const res = await fetch('/api/rooms/mine', { headers: API.headers() });
  if (!res.ok) return;
  myRooms = await res.json();
  renderMyRooms();
}

async function loadAllRooms() {
  const res = await fetch('/api/rooms');
  const rooms = await res.json();
  const wrap = document.getElementById('rooms');
  wrap.className = 'room-grid';
  wrap.innerHTML = '';
  const joined = new Set((myRooms || []).map(r => r.id));
  for (const r of rooms) {
    const card = document.createElement('div');
    card.className = 'room-card';
    const isJoined = joined.has(r.id);
    card.innerHTML = `
      <div class=\"card-banner\"></div>
      <div class=\"card-body\">
        <div class=\"name\">${r.name}</div>
        <div class=\"meta\">${r.topic || 'General'}</div>
        <div class=\"meta\">Members: ${r.memberCount}/${r.maxMembers}</div>
        <div class=\"actions\"><button class=\"nes-btn ${isJoined ? '' : 'is-primary'}\" data-id=\"${r.id}\">${isJoined ? 'Joined' : 'Join'}</button></div>
      </div>`;
    card.querySelector('button').addEventListener('click', async () => {
      if (!isJoined) {
        await joinRoom(r.id);
        await loadMyRooms();
        showPanel('chat');
        openRoom(r.id, r.name);
      } else {
        showPanel('chat');
        openRoom(r.id, r.name);
      }
    });
    wrap.appendChild(card);
  }
}

function showPanel(which) {
  const createCard = document.getElementById('create-room-card');
  const browse = document.getElementById('browse-list');
  if (which === 'create') { createCard.hidden = false; browse.hidden = true; }
  else if (which === 'browse') { createCard.hidden = true; browse.hidden = false; }
  else { createCard.hidden = true; browse.hidden = true; }
}

async function createRoom() {
  const err = document.getElementById('room-error');
  err.textContent = '';
  if (!API.token) {
    err.textContent = 'Please login to create room';
    return;
  }
  const name = document.getElementById('room-name').value.trim();
  const topic = document.getElementById('room-topic').value.trim();
  const maxMembers = Number(document.getElementById('room-max').value) || 10;
  const res = await fetch('/api/rooms', {
    method: 'POST',
    headers: API.headers(),
    body: JSON.stringify({ name, topic, maxMembers })
  });
  if (!res.ok) {
    const data = await res.json();
    err.textContent = data.error || 'Failed to create room';
  } else {
    document.getElementById('room-name').value = '';
    document.getElementById('room-topic').value = '';
    await loadMyRooms();
  }
}

async function joinRoom(id) {
  if (!API.token) {
    alert('Login required');
    return;
  }
  const res = await fetch(`/api/rooms/${id}/join`, { method: 'POST', headers: API.headers() });
  if (!res.ok) {
    const data = await res.json();
    alert(data.error || 'Failed to join');
    return;
  }
}

async function openRoom(id, name) {
  currentRoomId = id;
  document.getElementById('chat-room-title').textContent = name || 'Chat';
  await connectSocket();
  await loadMessages();
  updateRoomDetails();
}

async function leaveCurrentRoom() {
  if (!currentRoomId) return;
  try {
    const res = await fetch(`/api/rooms/${currentRoomId}/leave`, {
      method: 'DELETE',
      headers: API.headers()
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      alert(data.error || 'Failed to leave room');
      return;
    }

    if (socket) {
      try { socket.emit('room:join', null); } catch {}
    }

    currentRoomId = null;
    const log = document.getElementById('chat-log');
    if (log) log.innerHTML = '';
    const title = document.getElementById('chat-room-title');
    if (title) title.textContent = 'Chat';

    await loadMyRooms();
    showPanel('browse');
    try { await loadAllRooms(); } catch {}
    updateRoomDetails();
  } catch (e) {
    alert('Failed to leave room');
  }
}

async function loadMessages() {
  if (!currentRoomId) return;
  const res = await fetch(`/api/rooms/${currentRoomId}/messages`, { headers: API.headers() });
  if (!res.ok) return;
  const msgs = await res.json();
  const log = document.getElementById('chat-log');
  log.innerHTML = '';
  for (const m of msgs) appendMessage(m);
  log.scrollTop = log.scrollHeight;
}

function appendMessage(msg) {
  const log = document.getElementById('chat-log');
  const wrap = document.createElement('div');
  wrap.className = 'msg' + (currentUser && msg.userId === currentUser.id ? ' you' : '');
  const bubble = document.createElement('div');
  bubble.className = 'bubble nes-container';
  bubble.innerHTML = `<div>${escapeHtml(msg.text)}</div><div class="meta">${msg.userName || 'User'} • ${new Date(msg.createdAt).toLocaleTimeString()}</div>`;
  wrap.appendChild(bubble);
  log.appendChild(wrap);
}

function escapeHtml(s='') { return s.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','\'':'&#39;'}[c])); }

async function connectSocket() {
  if (!currentRoomId) return;
  if (!socket) socket = io();
  if (!currentUser) currentUser = await ensureMe();
  if (currentUser) socket.emit('auth', currentUser);
  socket.emit('room:join', currentRoomId);

  socket.off('room:message');
  socket.on('room:message', (msg) => {
    if (msg && msg.roomId && msg.roomId !== currentRoomId) return;
    appendMessage(msg);
    const log = document.getElementById('chat-log');
    log.scrollTop = log.scrollHeight;
  });
}

async function sendMessage() {
  const input = document.getElementById('chat-text');
  const text = input.value.trim();
  if (!text || !socket || !currentRoomId) return;
  socket.emit('room:message', { roomId: currentRoomId, text });
  input.value = '';
}

function updateRoomDetails() {
  const r = myRooms.find(r => r.id === currentRoomId);
  const box = document.getElementById('room-details');
  if (!box) return;
  if (!r) { box.innerHTML = '<p>Select or join a room.</p>'; return; }
  box.innerHTML = `
    <p><strong>${r.name}</strong></p>
    <p>Topic: ${r.topic || 'General'}</p>
    <p>Members: ${r.memberCount}/${r.maxMembers}</p>
    <p>Created: ${new Date(r.createdAt).toLocaleString()}</p>
    <div style="margin-top:8px">
      <button class="nes-btn is-error" id="leave-room">Leave Room</button>
    </div>
  `;
  const leaveBtn = document.getElementById('leave-room');
  if (leaveBtn) leaveBtn.addEventListener('click', leaveCurrentRoom);
}

document.addEventListener('DOMContentLoaded', async () => {
  currentUser = await ensureMe();
  await loadMyRooms();
  document.getElementById('chat-send').addEventListener('click', sendMessage);
  document.getElementById('open-create').addEventListener('click', () => showPanel('create'));
  document.getElementById('browse-rooms').addEventListener('click', () => { showPanel('browse'); loadAllRooms(); });
  document.getElementById('create-room').addEventListener('click', createRoom);
  document.getElementById('room-search').addEventListener('input', (e) => renderMyRooms(e.target.value));
});
