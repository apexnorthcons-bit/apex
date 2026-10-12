# Deployment — buildPro

**Frontend:** Cloudflare Pages · **Backend:** Firebase (Auth + Firestore + Storage)
**Branches:** `feature/*` → `develop` (preview) → `main` (production)

Firebase project: `buildpro-8f006`

---

## What happens automatically once set up

| Event | Result |
|---|---|
| Push / PR to `develop` or `main` | GitHub Actions runs `npm run build` (status check) |
| Push to any branch | Cloudflare Pages builds a **preview** deployment |
| Merge to `main` | Cloudflare Pages deploys **production**; GitHub Actions deploys Firestore rules |
| Daily 12:00 UTC | GitHub Actions refreshes up to 10 material prices |

---

## One-time setup

### 1. GitHub repository

```bash
# from the repo root, on main
gh repo create buildpro --private --source=. --remote=origin --push
git checkout -b develop && git push -u origin develop && git checkout main
```

### 2. Firebase service-account key

Firebase Console → ⚙ Project settings → **Service accounts** → **Generate new private key**.
Keep the file as `serviceAccount.json` in the repo root (git-ignored). Used locally by
the price script; its contents also go into a GitHub secret below.

### 3. GitHub Actions secrets

Repo → **Settings → Secrets and variables → Actions → New repository secret**:

| Secret | Value |
|---|---|
| `FIREBASE_SERVICE_ACCOUNT` | entire contents of `serviceAccount.json` |
| `VITE_FIREBASE_API_KEY` | from `.env` |
| `VITE_FIREBASE_AUTH_DOMAIN` | from `.env` |
| `VITE_FIREBASE_PROJECT_ID` | from `.env` |
| `VITE_FIREBASE_STORAGE_BUCKET` | from `.env` |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | from `.env` |
| `VITE_FIREBASE_APP_ID` | from `.env` |

### 4. Cloudflare Pages

Cloudflare dashboard → **Workers & Pages → Create → Pages → Connect to Git** → pick the `buildpro` repo.

| Setting | Value |
|---|---|
| Production branch | `main` |
| Framework preset | Vite |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Node version | `22` (set build variable `NODE_VERSION=22`) |

**Environment variables** (Settings → Environment variables) — add all 6 `VITE_FIREBASE_*`
for **both** Production and Preview environments.

SPA routing is handled by `wrangler.jsonc` (`assets.not_found_handling:
single-page-application`) — already in the repo. Cloudflare deploys this project
as a Worker serving static assets from `dist/`.

### 5. Custom domain

Cloudflare Pages project → **Custom domains → Set up a domain** → enter your domain (or a
subdomain like `app.yourdomain.com`). Because the domain is already in Cloudflare, the DNS
record and SSL are created automatically. Wait for "Active".

### 5b. Public landing page (www)

`worker/index.js` routes by hostname (wired up in `wrangler.jsonc` with `run_worker_first`):

| Host | Serves |
|---|---|
| `homefixtoronto.ca` | 301 → `www.homefixtoronto.ca` |
| `www.homefixtoronto.ca` | `public/landingPage.html` at `/`, plus `/privacy`, `/terms`, static files; any other path 302 → same path on `app.` |
| `app.homefixtoronto.ca` (and previews) | the React app, unchanged |

`www` also serves `/api/showcase` (see `worker/showcase.js`): published entries from
the Firestore `showcase` collection, read anonymously over REST and cached for 5 minutes.
Owners publish from a project's **Website** button in the app.

All three hostnames are custom domains on the same Worker (declared in `routes`). If
the apex or `www` already has a DNS record, delete it first or the deploy will refuse
to attach the domain.

### 6. Firebase Auth authorized domains

Firebase Console → **Authentication → Settings → Authorized domains → Add domain**:

- `buildpro.pages.dev` (or whatever Pages assigns)
- your custom domain

Without this, Google sign-in fails in production with `auth/unauthorized-domain`.

### 7. Rules deploy

**Firestore rules** deploy automatically on merge to `main` (and can be run by hand):

```bash
GOOGLE_APPLICATION_CREDENTIALS=serviceAccount.json \
  npx firebase-tools deploy --only firestore:rules --project buildpro-8f006
```

**Storage rules** are static and must be deployed manually when `storage.rules`
changes, using your own login (the CI service-account key can't touch Storage):

```bash
firebase login
firebase deploy --only storage --project buildpro-8f006
```

### 8. Branch protection

Repo → **Settings → Branches → Add ruleset** for `main` and `develop`:
- Require a pull request before merging
- Require status check **Build** to pass
- Block direct pushes

---

## Daily workflow

```bash
git checkout develop && git pull
git checkout -b feature/thing
# …work…
git push -u origin feature/thing
gh pr create --base develop        # CI build check + Pages preview URL
# review, merge → develop preview updates
gh pr create --base main --head develop   # promote
# merge → production deploy + rules deploy
```

## Rollback

- **App:** Cloudflare Pages → Deployments → pick a previous deployment → **Rollback**.
- **Rules:** `git revert <sha>` on `main`, push → CI redeploys the reverted rules.

---

## Known pre-launch items

- **Public share link exposes raw project/task docs** (costs, labor rates) to anyone with
  the link — the tracker UI hides them but they're readable in devtools. Decide: trusted
  clients only, or build a public-snapshot doc.
- Use a long random string for admin invite codes, not a guessable one.
- `CONTEXT.md` is stale (pre-RBAC).
