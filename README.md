# Study Buddy MVP

An MVP implementation of the Study Buddy platform described in Softcopy.docx. It provides:
- Authentication (register/login)
- Pomodoro timer (client-side) with optional session logging
- Forums (create posts, list, view, reply)
- Study Rooms with realtime text chat (Socket.IO)
- Light/Dark theme toggle persisted in localStorage

Stack:
- Backend: Node.js, Express, Socket.IO, JWT, bcryptjs
- Storage: JSON files (no external DB needed for MVP)
- Frontend: Static HTML/CSS/JS with NES.css from CDN

Directory layout:
- server/
  - src/
    - index.js (Express + Socket.IO server)
    - routes/ (auth, forum, rooms, timer)
    - middleware/ (auth)
    - models/db.js (JSON storage helpers)
    - data/ (auto-created JSON files for users, posts, rooms, sessions)
  - public/
    - index.html, login.html, register.html, pomodoro.html, forum.html, rooms.html
    - css/styles.css
    - js/*.js (main, theme, auth, pomodoro, forum, rooms)

Prerequisites:
- Windows 10/11
- Node.js LTS (download from https://nodejs.org). After install, restart PowerShell.

Quick start (PowerShell):
1. Install dependencies
   cd "C:\Users\nikit\OneDrive\Desktop\Projectfinal\server"
   npm install

2. (Optional) Set a JWT secret
   $env:JWT_SECRET = "your-strong-secret"

3. Run the server
   npm run dev

4. Open the app in your browser
   http://localhost:3000

Usage tips:
- Register a new user (Register page), then Login
- Pomodoro page runs the timer in the browser; if logged in, completed focus sessions are logged to /api/timer/sessions
- Forums page: create a post (requires login), view posts, and add replies
- Study Rooms: create a room (requires login), join a room, and chat in realtime
- Theme toggle: top-right button, persisted across visits

API overview:
- Auth
  - POST /api/auth/register { name, email, password }
  - POST /api/auth/login { email, password }
  - GET /api/auth/me (Bearer token)
- Forums
  - GET /api/forum/posts
  - GET /api/forum/posts/:id
  - POST /api/forum/posts (Bearer) { title, content, tags[] }
  - POST /api/forum/posts/:id/replies (Bearer) { content }
  - POST /api/forum/posts/:id/vote (Bearer) { direction: 'up'|'down'|'clear' }
- Study Rooms
  - GET /api/rooms
  - POST /api/rooms (Bearer) { name, topic?, maxMembers? }
  - POST /api/rooms/:id/join (Bearer)
  - Socket.IO events:
    - client -> server: 'auth' { id, name }, 'room:join' roomId, 'room:message' { roomId, text }
    - server -> client: 'room:message' message
- Timer
  - POST /api/timer/sessions (Bearer) { durationMinutes, type? }
  - GET /api/timer/sessions (Bearer)

Data persistence:
- JSON files are stored under server/src/data (auto-created).
- For production, replace JSON storage with a real DB (e.g., MySQL/Postgres). The routing contracts are designed to be easily portable.

Security notes (MVP):
- Passwords are hashed with bcryptjs.
- JWT tokens default to a dev secret; set JWT_SECRET for better security.
- No email verification or rate limiting in MVP; add these before any public deployment.

Troubleshooting:
- 'node' not recognized: Reinstall Node.js LTS and restart PowerShell.
- Port in use: Set PORT env var (e.g., $env:PORT=4000) before npm run dev; open http://localhost:4000
- Socket.IO not connecting: Ensure you access the app via http://localhost:PORT (no proxies) and firewall allows localhost.

License: MIT (for the MVP scaffolding)
