const API = {
  base: '',
  get token() {
    return localStorage.getItem('sb_token');
  },
  set token(val) {
    if (!val) localStorage.removeItem('sb_token');
    else localStorage.setItem('sb_token', val);
  },
  headers() {
    const h = { 'Content-Type': 'application/json' };
    if (this.token) h['Authorization'] = 'Bearer ' + this.token;
    return h;
  },
};

function setAuthLinks() {
  const span = document.getElementById('auth-links');
  if (!span) return;
  span.innerHTML = '';
}

function setupDropdowns() {
  document.querySelectorAll('.dropdown').forEach(drop => {
    const trigger = drop.querySelector('.icon-button, .profile-pic');
    if (!trigger) return;

    if (drop.id === 'notif-dropdown') {
      trigger.addEventListener('click', async (e) => {
        e.stopPropagation();
        drop.classList.toggle('active');
        document.querySelectorAll('.dropdown').forEach(other => { if (other !== drop) other.classList.remove('active'); });
        await renderNotificationsDropdown();
      });
      return;
    }

    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      drop.classList.toggle('active');
      document.querySelectorAll('.dropdown').forEach(other => { if (other !== drop) other.classList.remove('active'); });
    });
  });

  document.addEventListener('click', () => {
    document.querySelectorAll('.dropdown').forEach(d => d.classList.remove('active'));
  });

  const menuLogout = document.getElementById('menu-logout');
  if (menuLogout) {
    menuLogout.addEventListener('click', (e) => {
      e.preventDefault();
      API.token = '';
      window.location.href = '/';
    });
  }
}

async function renderNotificationsDropdown() {
  const menu = document.querySelector('#notif-dropdown .dropdown-menu');
  if (!menu) return;
  if (!API.token) { menu.innerHTML = '<a href="#">No new notifications</a>'; return; }
  menu.innerHTML = '<a href="#">Loading...</a>';
  try {
    const res = await fetch('/api/notifications', { headers: API.headers() });
    let items = [];
    if (res.ok) items = await res.json();
    if (!Array.isArray(items)) items = items?.items || [];
    menu.innerHTML = '';
    if (!items.length) { menu.innerHTML = '<a href="#">No new notifications</a>'; return; }
    items.slice(0, 10).forEach(n => {
      const a = document.createElement('a');
      const ts = n.createdAt ? new Date(n.createdAt).toLocaleTimeString() : '';
      a.href = '#';
      a.textContent = (n.title || n.text || n.message || 'Notification') + (ts ? ` • ${ts}` : '');
      menu.appendChild(a);
    });
    const more = document.createElement('a');
    more.href = '/profile.html';
    more.textContent = 'View all';
    menu.appendChild(more);
  } catch (e) {
    menu.innerHTML = '<a href="#">Failed to load</a>';
  }
}

document.addEventListener('DOMContentLoaded', () => {
  setAuthLinks();
  setupDropdowns();

  const path = window.location.pathname;
  const publicPages = new Set(['/gateway.html', '/login.html', '/register.html']);
  if (!API.token && !publicPages.has(path)) {
    window.location.replace('/gateway.html');
    return;
  }
  if (API.token && path === '/gateway.html') {
    window.location.replace('/');
  }
});

async function fetchMe() {
  try {
    const res = await fetch('/api/auth/me', { headers: API.headers() });
    if (!res.ok) return null;
    return await res.json();
  } catch { return null; }
}

function setProfileAvatar(user) {
  const el = document.querySelector('.profile-pic');
  if (!el) return;
  if (user && user.name) {
    const initials = user.name.split(/\s+/).map(s => s[0]).join('').slice(0,2).toUpperCase();
    el.style.backgroundImage = 'none';
    el.style.display = 'flex';
    el.style.alignItems = 'center';
    el.style.justifyContent = 'center';
    el.style.backgroundColor = '#f8d000';
    el.style.color = '#000';
    el.textContent = initials;
    el.title = user.name;
  }
}

async function updateNotificationsBadge() {
  const badge = document.getElementById('notif-count');
  if (!badge || !API.token) { if (badge) badge.hidden = true; return; }
  try {
    const res = await fetch('/api/notifications/count', { headers: API.headers() });
    if (!res.ok) { badge.hidden = true; return; }
    const { count } = await res.json();
    if (count > 0) { badge.hidden = false; badge.textContent = String(count); }
    else { badge.hidden = true; }
  } catch { if (badge) badge.hidden = true; }
}

(async () => {
  const me = await fetchMe();
  if (me) setProfileAvatar(me);
  updateNotificationsBadge();
  setInterval(updateNotificationsBadge, 20000);
})();

window.API = API;
