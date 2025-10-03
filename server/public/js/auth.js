document.addEventListener('DOMContentLoaded', () => {
  const loginForm = document.getElementById('login-form');
  const registerForm = document.getElementById('register-form');

  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = (loginForm.querySelector('#email') || document.getElementById('email')).value.trim();
      const password = (loginForm.querySelector('#password') || document.getElementById('password')).value;
      const err = document.getElementById('login-error');
      err.textContent = '';
      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: API.headers(),
          body: JSON.stringify({ email, password }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Login failed');
        API.token = data.token;
        window.location.href = '/';
      } catch (e) {
        err.textContent = e.message;
      }
    });
  }

  if (registerForm) {
    registerForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = (registerForm.querySelector('#name') || document.getElementById('name')).value.trim();
      const email = (registerForm.querySelector('#email') || document.getElementById('email')).value.trim();
      const password = (registerForm.querySelector('#password') || document.getElementById('password')).value;
      const err = document.getElementById('register-error');
      err.textContent = '';
      try {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: API.headers(),
          body: JSON.stringify({ name, email, password }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Register failed');
        if (loginForm) {
          const loginEmail = loginForm.querySelector('#email');
          const loginPass = loginForm.querySelector('#password');
          if (loginEmail) loginEmail.value = email;
          if (loginPass) loginPass.value = '';
          const info = document.getElementById('login-error');
          if (info) {
            info.classList.remove('is-error');
            info.classList.add('is-success');
            info.textContent = 'Registration successful. Please log in.';
          }
          loginForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else {
          const next = '/login.html?registered=1&e=' + encodeURIComponent(email);
          window.location.href = next;
        }
      } catch (e) {
        err.textContent = e.message;
      }
    });
  }

  const params = new URLSearchParams(location.search);
  if (loginForm && (params.get('registered') === '1' || params.has('e'))) {
    const emailInput = loginForm.querySelector('#email') || document.getElementById('email');
    if (emailInput && params.get('e')) emailInput.value = params.get('e');
    const info = document.getElementById('login-error');
    if (info) {
      info.classList.remove('is-error');
      info.classList.add('is-success');
      info.textContent = 'Registration successful. Please log in.';
    }
  }
});
