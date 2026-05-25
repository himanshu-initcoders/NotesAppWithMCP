# 🖋️ Inkwell — AI-Powered Notes App

A beautiful, production-grade notes application built with **Next.js 15**, **Tailwind CSS**, **Drizzle ORM**, **PostgreSQL**, and a custom **MCP (Model Context Protocol) server** for AI-powered note management.

---

## ✨ Features

- 🔐 **Auth** — Register & login with JWT sessions (NextAuth v5)
- 📝 **Notes CRUD** — Create, edit, delete, pin, color-code notes
- 🔍 **Smart Search** — Full-text search across title, content & tags
- 🤖 **AI Assistant** — Natural language note search ("Find my Stripe meeting notes")
- ✨ **AI Summaries** — One-click AI summaries per note
- 🔧 **MCP Server** — Standalone server exposing 5 tools for AI integration
- 🎨 **Beautiful UI** — Parchment/ink aesthetic with Playfair Display typography

---

## 🏗️ Project Structure

```
notes-app/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── auth/          # NextAuth + register
│   │   │   ├── notes/         # CRUD + summarize
│   │   │   └── chat/          # AI chat endpoint
│   │   ├── dashboard/         # Protected pages
│   │   │   ├── page.tsx       # Notes grid
│   │   │   ├── search/        # Search page
│   │   │   └── ai/            # AI assistant chat
│   │   ├── login/
│   │   └── register/
│   ├── components/
│   │   ├── layout/            # Sidebar, header, stats
│   │   └── notes/             # Cards, modals, grid
│   └── lib/
│       ├── db/                # Drizzle schema + queries
│       ├── auth/              # NextAuth config
│       ├── ai.ts              # Gemini / OpenRouter
│       └── mcp/client.ts      # MCP server client
├── mcp-server/                # Standalone MCP HTTP server
│   └── src/index.ts
└── drizzle/                   # SQL migrations
```

---

## 🚀 Quick Start

### 1. Install dependencies

```bash
npm install
cd mcp-server && npm install && cd ..
```

### 2. Configure environment

```bash
cp .env.example .env.local
```

Edit `.env.local`:

```env
# PostgreSQL (Neon, Supabase, local, etc.)
DATABASE_URL="postgresql://user:password@host:5432/notes_db"

# NextAuth secret (generate: openssl rand -base64 32)
AUTH_SECRET="your-secret-here"

# Choose AI provider
AI_PROVIDER="gemini"               # or "openrouter"
GEMINI_API_KEY="..."               # if using Gemini
OPENROUTER_API_KEY="..."           # if using OpenRouter
OPENROUTER_MODEL="anthropic/claude-3.5-sonnet"

# MCP Server
MCP_SERVER_URL="http://localhost:3001"
MCP_API_KEY="your-mcp-key"         # any random string
```

### 3. Set up the database

```bash
# Push schema to your DB
npm run db:push

# Or apply the SQL migration directly
psql $DATABASE_URL -f drizzle/0000_initial.sql
```

### 4. Run in development

```bash
# Terminal 1 — Next.js app
npm run dev

# Terminal 2 — MCP server
npm run mcp:dev
```

Visit **http://localhost:3000**

---

## 🔧 MCP Server

The MCP server runs independently on port `3001` and exposes these tools:

| Tool | Endpoint | Purpose |
|---|---|---|
| `create_note` | POST /invoke | Create a new note |
| `search_notes` | POST /invoke | Full-text search across notes |
| `get_note` | POST /invoke | Fetch a single note by ID |
| `delete_note` | POST /invoke | Delete a note |
| `summarize_note` | POST /invoke | Generate AI summary |

### Example MCP call

```bash
curl -X POST http://localhost:3001/invoke \
  -H "Authorization: Bearer your-mcp-key" \
  -H "Content-Type: application/json" \
  -d '{
    "tool": "search_notes",
    "params": { "query": "Stripe meeting" },
    "userId": "user-uuid-here"
  }'
```

### List all tools

```bash
curl http://localhost:3001/tools
```

---

## 🤖 AI Integration

The app supports **two AI providers**:

### Google Gemini (default)
1. Get API key from [Google AI Studio](https://aistudio.google.com)
2. Set `AI_PROVIDER=gemini` and `GEMINI_API_KEY=...`

### OpenRouter
1. Get API key from [OpenRouter](https://openrouter.ai)
2. Set `AI_PROVIDER=openrouter` and `OPENROUTER_API_KEY=...`
3. Choose a model: `OPENROUTER_MODEL=anthropic/claude-3.5-sonnet`

---

## 🗄️ Database Commands

```bash
npm run db:generate    # Generate migration files from schema
npm run db:migrate     # Apply pending migrations
npm run db:push        # Push schema directly (dev only)
npm run db:studio      # Open Drizzle Studio (GUI)
```

---

## 🌐 Deployment

### Vercel (recommended)

1. Push to GitHub
2. Import to Vercel
3. Add all environment variables
4. Deploy

For the MCP server, deploy separately to Railway, Render, or Fly.io and update `MCP_SERVER_URL`.

### Docker (optional)

```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --production
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
```

---

## 🎨 Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 15 (App Router) |
| Styling | Tailwind CSS + custom design tokens |
| Database | PostgreSQL |
| ORM | Drizzle ORM |
| Auth | NextAuth v5 (Credentials) |
| AI (primary) | Google Gemini 1.5 Flash |
| AI (alt) | OpenRouter (Claude, GPT-4, etc.) |
| MCP Server | Express.js + custom tool handlers |
| Validation | Zod |
| Forms | React Hook Form |
| Toasts | Sonner |
| Icons | Lucide React |
| Fonts | Playfair Display + Lora |
