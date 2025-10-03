let currentPostId = null;
let currentCategory = 'all';

function deriveTagsFromTitle(title='') {
  const t = title.toLowerCase();
  const tags = new Set();
  if (/(math|algebra|calculus|geometry|physics|chem(istry)?|biology|science)/.test(t)) tags.add('Math & Science');
  if (/(tech|program(ming)?|code|computer|cs|software|react|node|java(script)?|python|web)/.test(t)) tags.add('Tech');
  if (/(commerce|business|account|finance|marketing|economics|economy|management|entrepreneur(ship)?)/.test(t)) tags.add('Commerce & Business');
  if (/(language|english|hindi|spanish|french|german|grammar|literature|linguistics)/.test(t)) tags.add('Languages');
  if (/(history|philosophy|sociology|political|civics|psychology|humanities|anthropology)/.test(t)) tags.add('Humanities');
  return Array.from(tags);
}

function postMatchesCategory(p) {
  if (currentCategory === 'all') return true;
  const tagList = [
    ...((p.tags || []).map(t => String(t).toLowerCase())),
    ...deriveTagsFromTitle(p.title || '').map(t => t.toLowerCase())
  ];
  if (currentCategory === 'math') return tagList.some(t => /math|science|physics|chem|bio/.test(t));
  if (currentCategory === 'tech') return tagList.some(t => /tech|program|code|cs|react|js|java/.test(t));
  if (currentCategory === 'commerce') return tagList.some(t => /commerce|business|account|finance|marketing|economics|management|entrepreneur/.test(t));
  if (currentCategory === 'lang') return tagList.some(t => /language|english|hindi|spanish|french|german|grammar|literature|linguistics/.test(t));
  if (currentCategory === 'humanities') return tagList.some(t => /history|philosophy|sociology|political|civics|psychology|humanities|anthropology/.test(t));
  return true;
}

async function loadPosts() {
  const res = await fetch('/api/forum/posts');
  const all = await res.json();
  const posts = all.filter(postMatchesCategory);
  const wrap = document.getElementById('posts');
  wrap.innerHTML = '';
  for (const p of posts) {
    const div = document.createElement('div');
    div.className = 'forum-card';
    const derived = deriveTagsFromTitle(p.title || '');
    const displayTags = (p.tags && p.tags.length ? p.tags : derived);
    const tags = (displayTags || []).map(t => `<span class=\"nes-badge\"><span class=\"is-primary\">${t}</span></span>`).join(' ');
    div.innerHTML = `
      <div>
        <h4 style=\"margin:0 0 6px\">${p.title}</h4>
        <p style=\"margin:0 0 6px; font-size:12px; opacity:.8\">${new Date(p.createdAt).toLocaleString()} · Replies: ${p.replyCount}</p>
        <div>${tags}</div>
      </div>
      <button class=\"nes-btn\" data-id=\"${p.id}\">View</button>
    `;
    div.querySelector('button').addEventListener('click', () => openPost(p.id));
    wrap.appendChild(div);
  }
  if (!wrap.children.length) {
    wrap.innerHTML = '<p>No posts for this category yet.</p>';
  }
}

async function createPost() {
  const err = document.getElementById('post-error');
  err.textContent = '';
  if (!API.token) {
    err.textContent = 'Please login to post';
    return;
  }
  const title = document.getElementById('post-title').value.trim();
  const content = document.getElementById('post-content').value.trim();
  const tags = document.getElementById('post-tags').value.split(',').map(t => t.trim()).filter(Boolean);
  try {
    const res = await fetch('/api/forum/posts', {
      method: 'POST',
      headers: API.headers(),
      body: JSON.stringify({ title, content, tags }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to post');
    document.getElementById('post-title').value = '';
    document.getElementById('post-content').value = '';
    document.getElementById('post-tags').value = '';
    await loadPosts();
    openPost(data.id);
  } catch (e) {
    err.textContent = e.message;
  }
}

async function openPost(id) {
  currentPostId = id;
  const res = await fetch('/api/forum/posts/' + id);
  const post = await res.json();
  const detail = document.getElementById('post-detail');
  const view = document.getElementById('post-view');
  const replies = document.getElementById('replies');
  detail.style.display = 'block';
  view.innerHTML = `<h3>${post.title}</h3><p>${post.content}</p><p><em>${new Date(post.createdAt).toLocaleString()}</em></p>`;
  replies.innerHTML = '';
  for (const r of (post.replies || [])) {
    const div = document.createElement('div');
    div.className = 'nes-container';
    div.innerHTML = `<p>${r.content}</p><p><em>${new Date(r.createdAt).toLocaleString()}</em></p>`;
    replies.appendChild(div);
  }
}

async function sendReply() {
  if (!API.token) {
    alert('Login required');
    return;
  }
  const content = document.getElementById('reply-content').value.trim();
  if (!content) return;
  const res = await fetch(`/api/forum/posts/${currentPostId}/replies`, {
    method: 'POST',
    headers: API.headers(),
    body: JSON.stringify({ content }),
  });
  if (res.ok) {
    document.getElementById('reply-content').value = '';
    openPost(currentPostId);
    loadPosts();
  }
}

document.addEventListener('DOMContentLoaded', () => {
  loadPosts();
  const createBtn = document.getElementById('create-post');
  if (createBtn) createBtn.addEventListener('click', createPost);
  const replyBtn = document.getElementById('reply-btn');
  if (replyBtn) replyBtn.addEventListener('click', sendReply);

  const toggle = document.getElementById('toggle-create');
  const card = document.getElementById('create-card');
  if (toggle && card) toggle.addEventListener('click', () => {
    card.style.display = card.style.display === 'none' ? 'block' : 'none';
  });

  document.querySelectorAll('.tab').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentCategory = btn.dataset.cat || 'all';
      loadPosts();
    });
  });
});
