let interval = null;
let remaining = 0;
let mode = 'focus';

function fmt(sec) {
  const m = Math.floor(sec / 60).toString().padStart(2, '0');
  const s = Math.floor(sec % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

function updateDisplay() {
  const disp = document.getElementById('timer-display');
  disp.textContent = fmt(remaining);
}

function startTimer() {
  const focusMin = Math.max(10, Math.min(240, Number(document.getElementById('focus-min').value) || 25));
  const breakMin = Math.max(5, Math.min(240, Number(document.getElementById('break-min').value) || 5));
  mode = 'focus';
  remaining = focusMin * 60;
  updateDisplay();
  document.getElementById('timer-status').textContent = 'Focus started';

  clearInterval(interval);
  interval = setInterval(async () => {
    remaining -= 1;
    updateDisplay();
    if (remaining <= 0) {
      clearInterval(interval);
      if (mode === 'focus') {
        if (API.token) {
          try {
            await fetch('/api/timer/sessions', {
              method: 'POST',
              headers: API.headers(),
              body: JSON.stringify({ durationMinutes: focusMin, type: 'focus' }),
            });
          } catch {}
        }
        mode = 'break';
        remaining = breakMin * 60;
        document.getElementById('timer-status').textContent = 'Break started';
        interval = setInterval(() => {
          remaining -= 1;
          updateDisplay();
          if (remaining <= 0) {
            clearInterval(interval);
            document.getElementById('timer-status').textContent = 'Session complete';
          }
        }, 1000);
      }
    }
  }, 1000);
}

function stopTimer() {
  clearInterval(interval);
  document.getElementById('timer-status').textContent = 'Stopped';
}

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('start-btn').addEventListener('click', startTimer);
  document.getElementById('stop-btn').addEventListener('click', stopTimer);
  remaining = (Number(document.getElementById('focus-min').value) || 25) * 60;
  updateDisplay();
});
