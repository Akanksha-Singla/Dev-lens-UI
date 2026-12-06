# DevLens UI — Project Guide & Flow

**devlens-ui** is the React single-page application for DevLens. It gives developers a dashboard to sign in with GitHub, connect repositories, watch indexing and sync status, ask codebase questions with cited sources, explore import impact, and group repos into workspaces.

The UI does **not** talk to GitHub or run indexing itself. It calls **devlens-backend** over HTTP with **session cookies**. See the full stack picture in [devlens-backend/docs/working-and-flow.md](../../devlens-backend/docs/working-and-flow.md).

---

## What problem the UI solves

Backend workers and databases are invisible to most users. The UI turns DevLens into a product:

| User goal | Where in the app |
|-----------|------------------|
| Sign in securely | `/login` → GitHub OAuth via API |
| See repo health at a glance | `/dashboard` — indexed count, stale repos, failures |
| Connect GitHub repos | Modals + `/repositories` |
| Wait for / retry indexing | Repository detail — progress polling, re-index |
| Ask questions with citations | `/ask` — chat + markdown + GitHub links |
| Understand import relationships | `/repositories/:id/impact` |
| Query multiple repos together | Workspaces + Ask “Workspace” mode |

---

## Tech stack

| Layer | Choice |
|-------|--------|
| Framework | React 19 |
| Build | Vite 8 |
| Routing | React Router 7 |
| Server state | TanStack React Query |
| HTTP | Axios (`withCredentials: true`) |
| Styling | Tailwind CSS 4 + custom `App.css` / `index.css` |
| Markdown (answers) | react-markdown, remark-gfm, rehype-highlight |
| Icons | lucide-react, react-icons |

---

## Local development

```bash
npm install
npm run dev
```

| Item | Detail |
|------|--------|
| Dev server | Typically `http://localhost:5173` |
| API proxy | Vite proxies `/api` → `http://localhost:3000` (see `vite.config.ts`) |
| `VITE_API_URL` | Optional; defaults to `/api` (use with proxy in dev) |

Start **devlens-backend** (`npm run dev`) before using the UI so auth, repos, and Q&A work.

---

## Repository layout

```
devlens-ui/
├── src/
│   ├── App.tsx              # Routes, theme, QueryClient, auth wrapper
│   ├── main.tsx             # React entry
│   ├── index.css / App.css  # Global + app styling
│   ├── context/
│   │   └── AuthContext.tsx  # Session user via React Query
│   ├── layouts/
│   │   └── DashboardLayout.tsx  # Navbar + sidebar shell
│   ├── pages/               # Route screens
│   ├── components/          # Reusable UI
│   └── services/            # API clients (axios)
├── docs/
│   └── working-and-flow.md  # This file
└── vite.config.ts           # Dev proxy to backend
```

---

## Application bootstrap

```mermaid
flowchart TB
  subgraph App
    EB[ErrorBoundary]
    QC[QueryClientProvider]
    AP[AuthProvider]
    BR[BrowserRouter]
  end
  EB --> QC --> AP --> BR
  BR --> Public["/login"]
  BR --> Protected[RequireAuth + DashboardLayout]
  Protected --> Pages[Dashboard, Repos, Ask, ...]
```

- **Theme:** Light/dark stored in `localStorage` (`devlens-theme`), applied via `data-theme` on `<html>`.
- **Lazy routes:** `RepositoryDetails`, `CodebaseAsk`, and `ImpactPage` are code-split with `React.lazy` and a shared loading fallback.

---

## Routing

| Path | Auth | Page | Purpose |
|------|------|------|---------|
| `/` | — | Redirect | → `/dashboard` |
| `/login` | Public | `Login` | GitHub sign-in; redirects if already authenticated |
| `/dashboard` | Required | `Dashboard` | Overview metrics and shortcuts |
| `/repositories` | Required | `Repository` | List all connected repos |
| `/repositories/:id` | Required | `RepositoryDetails` | Sync, refs, indexing, delete |
| `/repositories/:id/impact` | Required | `ImpactPage` | Import impact search |
| `/ask` | Required | `CodebaseAsk` | RAG chat |
| `*` | — | Redirect | → `/dashboard` |

**Guards:** `RequireAuth` loads `GET /api/auth/me`; unauthenticated users go to `/login` (with `state.from` for optional return navigation).

**Layout:** Authenticated pages share `DashboardLayout` (navbar, collapsible sidebar on small screens).

**Sidebar links:** Dashboard, Repositories, Codebase Q&A.

---

## Authentication flow (UI perspective)

1. User clicks **Sign in with GitHub** on `/login`.
2. Browser navigates to `{VITE_API_URL}/auth/github` (full page redirect, not XHR).
3. After GitHub + callback, backend sets **httpOnly** session cookie and redirects to `/dashboard`.
4. `AuthProvider` runs `fetchCurrentUser()` → `GET /api/auth/me`.
5. Navbar can call `logout()` → `POST /api/auth/logout` and clear query cache.

OAuth failures surface as `/login?error=auth_failed`.

The UI never receives or stores GitHub access tokens.

---

## Services layer (API mapping)

All services use `src/services/api.ts`: axios instance with `baseURL` and `withCredentials: true`. Errors normalize `ReturnMessage` or `message` from JSON responses.

### `authService.ts`

| Function | API |
|----------|-----|
| `getGitHubLoginUrl()` | Builds redirect URL for OAuth start |
| `fetchCurrentUser()` | `GET /auth/me` |
| `logout()` | `POST /auth/logout` |

### `githubService.ts`

| Function | API |
|----------|-----|
| List repos for picker | `GET /github/repos` (used by connect modal) |

### `repositoryService.ts`

| Function | API |
|----------|-----|
| `getRepositories` | `GET /repositories/getRepositories` |
| `getRepositoryById` | `GET /repositories/getRepositoryById/:id` |
| `connectRepository` | `POST /repositories/connect` |
| `startIndexing` | `POST /repositories/indexRepository/:id` |
| `getIndexingStatus` | `GET /repositories/indexRepository/:id/status` |
| `deleteRepository` | `DELETE /repositories/deleteUserRepository/:id` |
| `getSyncStatus` | `GET /repositories/:id/sync-status` |
| `patchSyncEnabled` | `PATCH /repositories/:id/sync` |
| `triggerSyncNow` | `POST /repositories/:id/sync-now` |
| `getRepositoryRefs` | `GET /repositories/:id/refs` |
| `indexRepositoryRef` | `POST /repositories/:id/index-ref` |
| `getOnboardingPrompts` | `GET /repositories/:id/onboarding` |
| `askCodebase` | `POST /llm/ask` |

Most repository endpoints return an envelope: `{ ResultCode, ReturnMessage, Responsedata }` — unwrapped by `unwrap()`.

`askCodebase` returns `{ answer, sources }` directly (no envelope).

### `workspaceService.ts`

| Function | API |
|----------|-----|
| `listWorkspaces` | `GET /workspaces` |
| `getWorkspace` | `GET /workspaces/:id` |
| `createWorkspace` | `POST /workspaces` |
| `updateWorkspace` | `PATCH /workspaces/:id` |
| `deleteWorkspace` | `DELETE /workspaces/:id` |

### `impactService.ts`

| Function | API |
|----------|-----|
| `getImpact` | `GET /repositories/:id/impact?q=...` (optional `ref`) |

---

## React Query conventions

Common **query keys** (invalidate these after mutations):

| Key | Used for |
|-----|----------|
| `["auth", "me"]` | Current user |
| `["repositories"]` | Repo lists (dashboard, ask, modals) |
| `["repository", id]` | Single repo detail |
| `["indexing-status", id]` | Job progress |
| `["sync-status", id]` | Stale vs remote HEAD |
| `["refs", id]` | Branch/ref index states |
| `["workspaces"]` | Workspace list |
| `["onboarding", id]` | Suggested questions on Ask |
| `["impact", id, query]` | Impact results |

**Polling:**

- **Indexing:** `RepositoryDetails` refetches status every ~1.6s while job is `pending`, `queued`, `waiting`, `processing`, or `indexing`.
- **Sync status:** Refetch every 60s on repository detail.

Default query options in `App.tsx`: `staleTime: 15s`, `retry: 1`, `refetchOnWindowFocus: true`.

---

## Page flows

### Dashboard (`Dashboard.tsx`)

- Loads repositories and workspaces.
- Shows metrics: total repos, indexed count, stale count.
- Alerts when repos are stale or indexing failed.
- **Connect repository** → `ConnectRepositoryModal` (GitHub list → `connectRepository`).
- **+ Workspace** → `WorkspaceModal` (name + multi-select repos).
- Quick link to **Codebase Q&A** and recent repo rows with `StatusBadge`.

### Repositories list (`Repository.tsx`)

- Table/list of connected repos with status and links to detail.

### Repository details (`RepositoryDetails.tsx`)

- Metadata, link to GitHub, `StatusBadge`.
- **Re-index** via `startIndexing`.
- Live **indexing job** progress from `getIndexingStatus`.
- **Sync:** enable/disable, `sync-now`, display indexed vs remote SHA and stale flag.
- **Refs:** list branches/refs and trigger `indexRepositoryRef`.
- Link to **Impact** page.
- **Delete** repository (confirms, then navigates to list).
- User-friendly mapping for common index errors (403, 404, rate limit, encryption config).

### Codebase Q&A (`CodebaseAsk.tsx`)

- **Context mode:** single repo vs workspace.
- Repo mode: dropdown of repositories, optional **ref** (branch), onboarding chips from `getOnboardingPrompts`.
- Workspace mode: workspace dropdown; calls `askCodebase` with `workspaceId`.
- Chat UI: user messages + assistant markdown answers.
- **Sources:** each chunk links to GitHub blob URL with line range (`SourceReference`).
- Deep link: `?repositoryId=` in URL pre-selects a repo.

### Impact (`ImpactPage.tsx`)

- User submits symbol or file path.
- Displays incoming/outgoing import edges and related code snippets from API.

### Login (`Login.tsx`)

- Marketing copy aligned with product (“Your code, in focus”).
- Full redirect to GitHub OAuth URL.

---

## Key components

| Component | Role |
|-----------|------|
| `RequireAuth` | Session gate for protected routes |
| `DashboardLayout` | Shell: navbar, sidebar, main outlet |
| `Navbar` | Brand, theme toggle, user menu / logout |
| `Sidebar` | Primary navigation |
| `ConnectRepositoryModal` | Fetch GitHub repos, connect selection |
| `WorkspaceModal` | Create workspace with repo membership |
| `StatusBadge` | Visual state: indexed, indexing, failed, neutral |
| `ErrorBoundary` | Catches render errors at app root |

---

## Styling and UX

- **Design tokens** and layout live mainly in `App.css` and `index.css` (dashboard cards, ask chat, login split layout, skeleton loaders).
- **Fonts:** IBM Plex Mono + Manrope (`@fontsource/*`).
- **Accessibility:** `aria-label` on nav and forms; alert roles on dashboard errors.
- **Loading:** Route-level suspense, skeleton rows, `route-loading` spinners.

---

## End-to-end user journey

```mermaid
sequenceDiagram
  participant U as User
  participant UI as devlens-ui
  participant API as devlens-backend

  U->>UI: Sign in
  UI->>API: Redirect OAuth
  API->>UI: Cookie + /dashboard

  U->>UI: Connect repository
  UI->>API: POST /repositories/connect
  Note over API: Enqueue indexing worker

  loop Until indexed
    UI->>API: GET indexing status
  end

  U->>UI: Ask question on /ask
  UI->>API: POST /llm/ask
  API->>UI: answer + sources
  UI->>U: Markdown + GitHub links
```

---

## Production build

```bash
npm run build   # tsc + vite build
npm run preview # Static preview of production bundle
```

Set `VITE_API_URL` to your deployed API origin if the UI is not served behind the same host that proxies `/api`. Cookies and CORS must match backend `FRONTEND_URL` configuration.

---

## Related documentation

- [devlens-ui README](../README.md) — Quick start
- [devlens-backend docs](../../devlens-backend/docs/working-and-flow.md) — Indexing, RAG, sync, data model
- [devlens-backend README](../../devlens-backend/README.md) — OAuth app setup and API route table