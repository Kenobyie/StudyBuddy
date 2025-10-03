document.addEventListener('DOMContentLoaded', async () => {
  if (!window.API || !API.token) {
    window.location.replace('/gateway.html');
    return;
  }

  const me = await fetchMe();
  if (!me) {
    window.location.replace('/gateway.html');
    return;
  }

  const nameEl = document.getElementById('profile-name');
  const emailEl = document.getElementById('profile-email');
  const createdEl = document.getElementById('profile-created');
  if (nameEl) nameEl.textContent = me.name || 'User';
  if (emailEl) emailEl.textContent = me.email || '';
  if (createdEl) createdEl.textContent = me.createdAt ? `Member since ${new Date(me.createdAt).toLocaleDateString()}` : '';

  const avatar = document.getElementById('profile-avatar');
  if (avatar) {
    const initials = (me.name || 'U').split(/\s+/).map(s => s[0]).join('').slice(0,2).toUpperCase();
    avatar.style.backgroundImage = 'none';
    avatar.style.display = 'flex';
    avatar.style.alignItems = 'center';
    avatar.style.justifyContent = 'center';
    avatar.style.backgroundColor = '#f8d000';
    avatar.style.color = '#000';
    avatar.textContent = initials;
    avatar.title = me.name || 'User';
  }

  await renderNotificationsList('#profile-notifs');

  const logoutBtn = document.getElementById('logout-btn');
  if (logoutBtn) logoutBtn.addEventListener('click', (e) => {
    e.preventDefault();
    API.token = '';
    window.location.href = '/gateway.html';
  });
});

async function renderNotificationsList(containerSel) {
  const box = document.querySelector(containerSel);
  if (!box) return;
  box.innerHTML = '';
  try {
    const res = await fetch('/api/notifications', { headers: API.headers() });
    let items = [];
    if (res.ok) items = await res.json();
    if (!Array.isArray(items)) items = items?.items || [];
    if (!items.length) {
      const p = document.createElement('p');
      p.textContent = 'No notifications yet.';
      box.appendChild(p);
      return;
    }
    for (const n of items.slice(0, 20)) {
      const div = document.createElement('div');
      div.className = 'nes-container';
      const ts = n.createdAt ? new Date(n.createdAt).toLocaleString() : '';
      div.innerHTML = `<strong>${escapeHtml(n.title || 'Notification')}</strong><p style="margin:6px 0 0">${escapeHtml(n.text || n.message || '')}</p><p class="meta">${ts}</p>`;
      box.appendChild(div);
    }
  } catch {
    const p = document.createElement('p');
    p.textContent = 'Failed to load notifications.';
    box.appendChild(p);
  }
}

function escapeHtml(s='') { return s.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','\'':'&#39;'}[c])); }
