async function loadWelcome() {
  try {
    const res = await fetch('/api/auth/me', { headers: API.headers() });
    if (res.ok) {
      const me = await res.json();
      const el = document.getElementById('welcome-title');
      if (el) el.textContent = `Welcome, ${me.name}!`;
      const wrap = document.getElementById('home-sessions-wrap');
      if (wrap) wrap.style.display = '';
    }
  } catch {}
}

async function loadRecentPosts() {
  try {
    const res = await fetch('/api/forum/posts');
    const posts = await res.json();
    const list = document.getElementById('home-posts');
    list.innerHTML = '';
    for (const p of posts.slice(0, 5)) {
      const div = document.createElement('div');
      div.className = 'nes-container';
    div.innerHTML = `
        <h4>${p.title}</h4>
        <p>${new Date(p.createdAt).toLocaleString()} • Replies: ${p.replyCount}</p>
        <a class="nes-btn" href="/forum.html">Open in Forums</a>
      `;
      list.appendChild(div);
    }
    if (posts.length === 0) {
      const p = document.createElement('p');
      p.textContent = 'No posts yet. Be the first to ask a question!';
      list.appendChild(p);
    }
  } catch (e) {
    console.error(e);
  }
}

async function loadRooms() {
  try {
    const res = await fetch('/api/rooms');
    const rooms = await res.json();
    const list = document.getElementById('home-rooms');
    list.innerHTML = '';
    for (const r of rooms.slice(0, 5)) {
      const div = document.createElement('div');
      div.className = 'nes-container';
      div.innerHTML = `
        <h4>${r.name} <small>(${r.topic})</small></h4>
        <p>Members: ${r.memberCount}/${r.maxMembers}</p>
        <a class="nes-btn" href="/rooms.html">Join</a>
      `;
      list.appendChild(div);
    }
    if (rooms.length === 0) {
      const p = document.createElement('p');
      p.textContent = 'No rooms yet. Create one to get started!';
      list.appendChild(p);
    }
  } catch (e) {
    console.error(e);
  }
}

async function loadSessions() {
  try {
    const res = await fetch('/api/timer/sessions', { headers: API.headers() });
    if (!res.ok) return;
    const sessions = await res.json();
    const list = document.getElementById('home-sessions');
    list.innerHTML = '';
    const recent = sessions.slice(-5).reverse();
    let total = 0;
    for (const s of recent) {
      total += s.durationMinutes || 0;
      const div = document.createElement('div');
      div.className = 'nes-container';
      div.innerHTML = `<p>${s.type === 'break' ? 'Break' : 'Focus'} • ${s.durationMinutes} min • ${new Date(s.createdAt).toLocaleString()}</p>`;
      list.appendChild(div);
    }
    if (recent.length) {
      const summary = document.createElement('p');
      summary.innerHTML = `<strong>Total focus time (last ${recent.length}): ${total} min</strong>`;
      list.appendChild(summary);
    }
    if (sessions.length === 0) {
      const p = document.createElement('p');
      p.textContent = 'No sessions logged yet. Start a Pomodoro!';
      list.appendChild(p);
    }
  } catch (e) {
  }
}

function typewriter(el, text, speed = 80) {
  el.textContent = '';
  let i = 0;
  const tick = () => {
    if (i < text.length) {
      el.textContent += text.charAt(i++);
      setTimeout(tick, speed);
    }
  };
  tick();
}

const GREETINGS = [
  'Beep boop! Ready to study?',
  "Let's ace this session!",
  'May the focus be with you!',
  'Time to conquer your tasks!',
  'Stay sharp, stay awesome!'
];

document.addEventListener('DOMContentLoaded', () => {
  loadWelcome();
  loadRecentPosts();
  loadRooms();
  loadSessions();

  const el = document.getElementById('greeting-text');
  if (el && !el.hasAttribute('data-scripts-greeting')) {
    const msg = GREETINGS[Math.floor(Math.random() * GREETINGS.length)];
    typewriter(el, msg, 70);
  }
});
