const THEME_KEY = 'sb_theme';

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  const cb = document.getElementById('theme-toggle');
  if (cb && cb.type === 'checkbox') {
    cb.checked = theme === 'dark';
  }
}

function loadTheme() {
  const t = localStorage.getItem(THEME_KEY) || 'light';
  applyTheme(t);
}

document.addEventListener('DOMContentLoaded', () => {
  loadTheme();
  const cb = document.getElementById('theme-toggle');
  if (cb && cb.type === 'checkbox') {
    cb.checked = (document.documentElement.getAttribute('data-theme') || 'light') === 'dark';
    cb.addEventListener('change', () => {
      const next = cb.checked ? 'dark' : 'light';
      localStorage.setItem(THEME_KEY, next);
      applyTheme(next);
    });
  }
});
