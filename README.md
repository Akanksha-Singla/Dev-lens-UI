# DevLens UI

React client for DevLens — GitHub sign-in, repository connection, indexing status, and codebase Q&A.

## Local development

```bash
npm install
npm run dev
```

The Vite dev server proxies `/api` to `http://localhost:3000` and sends cookies (`withCredentials`) for session auth. Start the [backend](../devlens-backend) API and indexing worker first, then sign in via **Sign in with GitHub** on `/login`.

### Environment

| Variable | Default | Purpose |
|----------|---------|---------|
| `VITE_API_URL` | `/api` | API base URL (use `/api` with Vite proxy in dev) |

## Auth flow

1. `/login` → redirect to `/api/auth/github` (proxied to backend).
2. GitHub callback sets an httpOnly session cookie.
3. Protected routes (`/dashboard`, `/repositories`, `/ask`) require a valid session.

## Connect repository

Use **Connect repository** to pick a repo from your GitHub account (no manual repository ID). The backend stores canonical metadata and enqueues indexing automatically.

## Documentation

For routes, pages, services, React Query patterns, and user flows, see [docs/working-and-flow.md](docs/working-and-flow.md). The full backend indexing and RAG pipeline is documented in [devlens-backend/docs/working-and-flow.md](../devlens-backend/docs/working-and-flow.md).