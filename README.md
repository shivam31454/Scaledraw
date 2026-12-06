# Scalidraw

A real-time collaborative hand-drawn virtual whiteboard built with React, TypeScript, Vite, Tailwind CSS, Zustand, Node.js, Express, Socket.IO, and MongoDB.

## Features

- **Hand-Drawn Canvas:** Freehand pencil, shapes (rectangle, diamond, circle, line, arrow), inline text, image upload, and eraser powered by Rough.js.
- **Real-Time Collaboration:** Live multi-user drawing sync, live collaborator cursors, and room presence via Socket.IO.
- **Granular Access Control:** Share links with `Editor` or `Viewer` (read-only) permissions and update participant roles in real time.
- **Integrated Room Chat:** Persistent per-room messaging alongside the canvas.
- **Auto-Save & Dashboard:** Create, search, sort, and manage whiteboards with MongoDB persistence (and an in-memory fallback for quick local runs).
- **Exports:** Export boards as PNG, PDF, or copy directly to clipboard.

## Tech Stack

- **Frontend (`client/`):** React 18, TypeScript, Vite, Tailwind CSS, Zustand, Rough.js, Socket.IO Client, Axios
- **Backend (`server/`):** Node.js, Express, TypeScript, Socket.IO, Mongoose (MongoDB), JWT, bcrypt, Zod

## Project Structure

```text
scalidraw/
├── client/          # React + Vite frontend
├── server/          # Express + Socket.IO backend
├── shared/          # Shared TypeScript types
├── render.yaml      # Render backend deployment config
└── package.json     # Monorepo scripts
```

## Local Development

### 1. Install dependencies

```bash
npm install
npm --prefix server install
npm --prefix client install
```

### 2. Configure environment variables

Copy the example environment files and adjust as needed:

- `server/.env` (from `server/.env.example`):
  ```env
  PORT=5005
  NODE_ENV=development
  CLIENT_URL=http://localhost:5173
  MONGODB_URI=mongodb://127.0.0.1:27017/scalidraw
  JWT_SECRET=replace_with_a_long_random_secret
  JWT_EXPIRES_IN=7d
  ```

- `client/.env` (from `client/.env.example`):
  ```env
  VITE_API_BASE_URL=http://127.0.0.1:5005/api
  VITE_SOCKET_URL=http://127.0.0.1:5005
  ```

### 3. Start development servers

```bash
npm run dev
```

Or run them in separate terminals:

```bash
npm run dev:server
npm run dev:client
```

Open `http://127.0.0.1:5173` (or `http://localhost:5173`) in your browser.

## Production Build

```bash
npm run build
npm start
```

## Deployment

- **Frontend (`client/`):** Ready for **Vercel** (`client/vercel.json` handles SPA routing). Set `VITE_API_BASE_URL` and `VITE_SOCKET_URL`.
- **Backend (`server/`):** Ready for **Render** (`render.yaml` included). Set `MONGODB_URI`, `JWT_SECRET`, and `CLIENT_URL`.
