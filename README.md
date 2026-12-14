# Secure Connect and Communication Platform — Lab 4

A learning project implementing signup/login, bcrypt password hashing, JWT authentication,
protected Notes CRUD routes, authenticated Socket.IO chat, dotenv configuration, and Node.js EventEmitter.

## Requirements
- Node.js 18 or later
- MongoDB Community Server running locally, or a MongoDB Atlas connection string
- VS Code (recommended)

## Setup in VS Code
1. Extract the ZIP and open the `secure-connect-platform` folder in VS Code.
2. Open the terminal in that folder.
3. Install dependencies:
   ```bash
   npm install
   ```
4. Copy `.env.example` to a new file named `.env`.
5. Set `MONGODB_URI`, `DB_NAME`, and a long random `JWT_SECRET` in `.env`.
   - Local MongoDB: `mongodb://127.0.0.1:27017`
   - Atlas: paste your own connection string into `MONGODB_URI`.
6. Start MongoDB if you use a local installation.
7. Start the application:
   ```bash
   npm start
   ```
8. Open `http://localhost:5000`.

Do not share your `.env` file or commit it to Git.

## API endpoints

Base URL: `http://localhost:5000`

| Method | Endpoint | Purpose | Auth |
|---|---|---|---|
| GET | `/api/health` | Check server | No |
| POST | `/api/auth/signup` | Register user | No |
| POST | `/api/auth/login` | Login and receive JWT | No |
| GET | `/api/auth/me` | Current user profile | Bearer token |
| POST | `/api/notes` | Create note | Bearer token |
| GET | `/api/notes` | List your notes | Bearer token |
| GET | `/api/notes/:id` | Read one of your notes | Bearer token |
| PUT | `/api/notes/:id` | Update your note | Bearer token |
| DELETE | `/api/notes/:id` | Delete your note | Bearer token |

### Signup request
`POST /api/auth/signup`
```json
{
  "username": "Aarohi",
  "email": "aarohi@example.com",
  "password": "securepass123"
}
```

### Login request
`POST /api/auth/login`
```json
{
  "email": "aarohi@example.com",
  "password": "securepass123"
}
```
Copy the returned `token`. For protected API requests, add this header:
`Authorization: Bearer YOUR_TOKEN_HERE`

### Create note
`POST /api/notes`
```json
{
  "title": "My First Note",
  "content": "This is my first note."
}
```

## Real-time chat
The included browser interface connects to Socket.IO using the JWT from login.
It emits `join_room` with a room name and `chat_message` with `{ "room": "general", "message": "Hello" }`.
Messages are broadcast only to members of that room. Each socket connection is JWT-authenticated.

## Event-driven features
`src/events.js` creates a Node.js EventEmitter. The server listens for:
- `user:registered` — emitted after successful registration.
- `chat:message` — emitted when a chat message is broadcast.

## Project structure
```text
secure-connect-platform/
├── public/
│   ├── index.html
│   ├── style.css
│   └── app.js
├── src/
│   ├── db.js
│   ├── events.js
│   ├── middleware/auth.js
│   ├── routes/authRoutes.js
│   ├── routes/noteRoutes.js
│   └── socket/chat.js
├── .env.example
├── .gitignore
├── package.json
├── README.md
└── server.js
```

## Important learning notes
- Passwords are stored as bcrypt hashes, never as plain text.
- JWTs are verified by protected HTTP routes and Socket.IO middleware.
- Notes are scoped to the logged-in user's ID; users cannot read, edit, or delete another user's notes.
- The sample includes a `requireRole` middleware helper for role-based authorization. All newly registered users receive the `user` role. For a classroom RBAC demonstration, assign an admin role manually in your own test database and protect an admin-only route.
- This is an educational starter implementation, not a production deployment. For production, add rate limiting, request validation, HTTPS, secure token lifecycle/revocation, CSRF protections if using cookies, logging controls, and stronger operational hardening.

## Suggested practical demonstration
1. Register two different accounts.
2. Log in and show that a JWT is returned.
3. Call `GET /api/notes` without a token and show the 401 response.
4. Call it with a valid Bearer token.
5. Create, list, update, and delete a note using the API or browser interface.
6. Open the app in two browser sessions, join the same chat room, and exchange messages.
7. Show the terminal logs for EventEmitter events.
