# Renovation App — AI Agent Context

> This file is the single source of truth for any AI agent working on this project.
> Read this entire file before writing any code, making any decisions, or answering any questions.
> Always refer back to this file if you are unsure about a decision.

## IMPORTANT - always stick with theme. do not add custom

## 1. What Is This App?

A **project management web application** built specifically for a **home renovation contractor**.

The app helps the contractor:

- Manage customers (homeowners they work for)
- Create project quotes/proposals as Drafts
- Promote approved Drafts into Active projects
- Break projects down into tasks
- Track materials and labor costs per task
- Upload before/after photos per task and project
- See a dashboard overview of all work
- Export a professional PDF quote to share with customers

This is a **single-user app** — one contractor logs in and manages all their own data.
There is no customer-facing portal. No team collaboration. No real-time features needed.

---

## 2. Tech Stack

| Layer              | Technology         | Notes                                                                                            |
| ------------------ | ------------------ | ------------------------------------------------------------------------------------------------ |
| Frontend framework | React (Vite)       | Use functional components and hooks only. No class components.                                   |
| UI components      | shadcn/ui          | Use shadcn components as the base for all UI. Do not invent custom components if shadcn has one. |
| Styling            | Tailwind CSS       | Utility classes only. No custom CSS files unless absolutely necessary.                           |
| Authentication     | Firebase Auth      | Email/password login. Single user for now.                                                       |
| Database           | Firebase Firestore | NoSQL. All app data lives here.                                                                  |
| File storage       | Firebase Storage   | All photo uploads go here.                                                                       |
| Hosting            | Vercel             | Static React build deployed via GitHub integration.                                              |
| PDF export         | react-pdf or jsPDF | For quote export feature. Decide at implementation time.                                         |

---

## 3. Project Structure

```
src/
├── components/         # Reusable UI components (not pages)
│   ├── layout/         # Sidebar, Topbar, AppShell
│   ├── customers/      # Customer-related components
│   ├── projects/       # Project-related components
│   ├── tasks/          # Task-related components
│   └── ui/             # shadcn/ui generated components (do not edit manually)
├── pages/              # One file per route/page
│   ├── Dashboard.jsx
│   ├── Customers.jsx
│   ├── CustomerDetail.jsx
│   ├── Projects.jsx
│   ├── ProjectDetail.jsx
│   └── Login.jsx
├── firebase/           # Firebase config and service helpers
│   ├── config.js       # Firebase app initialization
│   ├── auth.js         # Auth helpers (login, logout, signup)
│   ├── firestore.js    # Firestore CRUD helpers
│   └── storage.js      # Storage upload/delete helpers
├── hooks/              # Custom React hooks
│   ├── useAuth.js      # Current user state
│   ├── useProjects.js  # Projects data fetching
│   ├── useCustomers.js # Customers data fetching
│   └── useTasks.js     # Tasks data fetching
├── context/            # React context providers
│   └── AuthContext.jsx # Wraps app with current user
├── lib/                # Utility functions
│   └── utils.js        # shadcn utility (cn function) + any helpers
└── App.jsx             # Routes defined here
```

---

## 4. Firebase Firestore Data Model

> Firestore is a NoSQL document database. Data is organized as collections of documents.
> All documents automatically get a unique `id` field when created.

### Collection: `users/{userId}`

```
{
  uid: string,
  email: string,
  name: string,
  createdAt: timestamp
}
```

> Each contractor has their own user document. All their data is scoped under their userId.

---

### Collection: `customers/{customerId}`

```
{
  id: string,
  userId: string,         // owner — always filter by this
  name: string,
  phone: string,
  email: string,
  address: string,
  createdAt: timestamp,
  updatedAt: timestamp
}
```

---

### Collection: `projects/{projectId}`

```
{
  id: string,
  userId: string,         // owner — always filter by this
  customerId: string,     // reference to customers collection
  customerName: string,   // denormalized for easy display without joins
  title: string,
  description: string,
  status: string,         // "draft" | "active" | "on_hold" | "completed"
  startDate: timestamp,
  endDate: timestamp,
  totalCost: number,      // auto-calculated sum of all task costs
  photos: array,          // array of { url: string, path: string, label: string }
  createdAt: timestamp,
  updatedAt: timestamp
}
```

---

### Collection: `tasks/{taskId}`

```
{
  id: string,
  userId: string,         // owner — always filter by this
  projectId: string,      // reference to projects collection
  title: string,
  description: string,
  status: string,         // "todo" | "in_progress" | "done"
  timeEstimate: number,   // hours
  timeActual: number,     // hours
  materials: array,       // see Materials schema below
  labor: array,           // see Labor schema below
  totalCost: number,      // auto-calculated: sum of materials + labor
  photos: array,          // array of { url: string, path: string, label: string, type: "before"|"after" }
  createdAt: timestamp,
  updatedAt: timestamp
}
```

#### Materials (embedded in task)

```
{
  id: string,             // local uuid
  name: string,           // e.g. "Ceramic tiles"
  quantity: number,       // e.g. 40
  unit: string,           // e.g. "pcs", "sqft", "bags"
  unitCost: number,       // e.g. 3.50
  totalCost: number       // quantity * unitCost (auto-calculated)
}
```

#### Labor (embedded in task)

```
{
  id: string,             // local uuid
  workerName: string,     // e.g. "John"
  hours: number,          // e.g. 6
  rate: number,           // e.g. 45 (per hour)
  totalCost: number       // hours * rate (auto-calculated)
}
```

---

## 5. Key Business Logic

### Cost Calculation (critical — always implement this way)

```
material.totalCost = material.quantity * material.unitCost
labor.totalCost = labor.hours * labor.rate

task.totalCost = sum(all materials totalCost) + sum(all labor totalCost)

project.totalCost = sum(all tasks totalCost)
```

> Whenever a material or labor entry is added/edited/deleted, recalculate task.totalCost and save it.
> Whenever a task totalCost changes, recalculate project.totalCost and save it.

---

### Draft → Active Promotion Flow

```
1. Contractor creates a project with status = "draft"
2. Contractor adds tasks, materials, labor to build the quote
3. Contractor shares quote with customer (verbally or via PDF export)
4. Customer approves
5. Contractor clicks "Activate Project" button on project detail page
6. Status changes from "draft" → "active"
7. Project now appears in Active projects on dashboard
```

> A Draft project behaves exactly like an Active project in terms of data.
> The only difference is the status field and how it appears in the UI.

---

### Photo Storage Path Convention

```
photos/{userId}/projects/{projectId}/{filename}
photos/{userId}/tasks/{taskId}/{filename}
```

> Always use this path structure in Firebase Storage.
> Store both the download URL and the storage path in Firestore so photos can be deleted later.

---

### Firestore Security Rules (important)

> Every query MUST filter by userId to ensure a contractor only sees their own data.
> Example: `where("userId", "==", currentUser.uid)`
> Never fetch all documents from a collection without a userId filter.

---

## 6. UI & Design Guidelines

- Use **shadcn/ui** components as the primary building blocks
- Layout: **fixed sidebar** on desktop, **bottom nav or hamburger** on mobile
- Color theme: neutral/slate base — professional, not colorful
- Dashboard uses **card-based layout** with key stats at the top
- Status badges use consistent colors:
  - Draft → gray
  - Active → blue
  - On Hold → yellow
  - Completed → green
- All lists (projects, customers, tasks) should show **empty states** with a helpful call to action
- All async operations should show **loading states**
- All destructive actions (delete) require a **confirmation dialog**
- The app must be **fully responsive** — contractor uses it on both phone and desktop

---

## 7A. Pages & Routes

| Route                | Page            | Description                                      |
| -------------------- | --------------- | ------------------------------------------------ |
| `/login`             | Login           | Email/password login and signup                  |
| `/`                  | Dashboard       | Overview — stats, recent projects, quick actions |
| `/customers`         | Customer List   | All customers with search                        |
| `/customers/:id`     | Customer Detail | Customer info + linked projects                  |
| `/projects`          | Project List    | All projects with status filter tabs             |
| `/projects/new`      | New Project     | Create project form                              |
| `/projects/:id`      | Project Detail  | Full project view with tasks and photos          |
| `/projects/:id/edit` | Edit Project    | Edit project form                                |

## 7B. Theme & Styling

> Do not change, override, or add custom colors outside of this theme.
> Always use the CSS variables defined in `src/index.css` via Tailwind utility classes.

- The app uses the **Yellow** theme from https://ui.shadcn.com/themes
- All colors are defined as CSS variables in `src/index.css`
- Never hardcode hex, rgb, or oklch color values anywhere in components
- Never install or use a different UI library alongside shadcn/ui
- Use `bg-background`, `text-foreground`, `bg-primary`, `text-muted-foreground` etc. — always use semantic Tailwind classes that map to the CSS variables
- Dark mode is supported via the `.dark` class — do not break dark mode when building components
- Border radius uses `--radius: 0.625rem` — use `rounded-md`, `rounded-lg` etc., never hardcode border radius
- Chart colors are available as `--chart-1` through `--chart-5` — use these for any data visualizations on the dashboard
- Sidebar has its own dedicated variables (`--sidebar`, `--sidebar-foreground`, etc.) — always use these for sidebar-specific styling, never use generic background colors in the sidebar

---

## 8. Search Behaviour

- Global search bar lives in the **topbar**, visible on all pages
- Search is **live/instant** as the user types (no submit button)
- Searches across: customer names, project titles, task titles
- Results are grouped by type (Customers / Projects / Tasks)
- Clicking a result navigates to that item's detail page

---

## 9. PDF Export

- Triggered from the Project Detail page via an "Export Quote" button
- PDF includes:
  - Contractor name
  - Customer details (name, address)
  - Project title and description
  - Start and end dates
  - Task list with materials, labor, and per-task cost
  - Grand total cost
- PDF should look clean and professional enough to hand to a customer

---

## 10. What This App Is NOT

> Do not add these features. They are out of scope.

- ❌ No customer-facing login or portal
- ❌ No real-time collaboration or multi-user editing
- ❌ No invoicing or payment processing
- ❌ No email sending
- ❌ No calendar or scheduling view
- ❌ No mobile app (React web only, but must be mobile responsive)
- ❌ No SaaS multi-tenancy or subscription billing
- ❌ No third-party integrations

---

## 11. Todo List Progress

> Update checkboxes as items are completed.

### Setup

- [ ] Initialize React app with Vite
- [ ] Setup Tailwind CSS + shadcn/ui
- [ ] Setup Firebase project (Auth, Firestore, Storage)
- [ ] Setup Vercel deployment + connect GitHub repo

### App Shell

- [ ] App layout — sidebar, topbar, main content area
- [ ] Sidebar navigation links
- [ ] Protected route wrapper
- [ ] Login / signup page
- [ ] Logout

### Customer Management

- [ ] Add customer (name, phone, email, address)
- [ ] Customer list page
- [ ] Customer detail page
- [ ] Edit / delete customer

### Projects

- [ ] Create project (link to customer, description, dates)
- [ ] Project list page with status badges
- [ ] Project detail page
- [ ] Edit / delete project
- [ ] Promote Draft → Active project

### Tasks

- [ ] Add task to a project
- [ ] Task list within project detail
- [ ] Edit / delete task
- [ ] Task status update
- [ ] Add materials to task
- [ ] Add labor to task
- [ ] Auto-calculate task total
- [ ] Auto-rollup project total cost

### Photos

- [ ] Upload photos to a project
- [ ] Upload photos to a task (before / after)
- [ ] Photo gallery view per project
- [ ] Delete photo

### Search

- [ ] Global search bar in topbar
- [ ] Search across customers, projects, tasks

### Dashboard

- [ ] Active projects count + list
- [ ] Draft projects pending
- [ ] Total revenue summary
- [ ] Recent projects
- [ ] Quick actions (New Project, New Customer)

### Export

- [ ] PDF quote export per project

## 12. Code Standards & Security Rules

> These rules are non-negotiable. Follow them on every single file, every single commit.

### No Hardcoded Secrets

- Never hardcode API keys, Firebase config values, or any secrets directly in code
- All secrets and config values must live in `.env` file at the root
- Access them via `import.meta.env.VITE_YOUR_KEY` in React
- The `.env` file must be in `.gitignore` — never commit it to GitHub
- Provide a `.env.example` file with all required keys listed but values left empty

### Environment Variables for This Project

```
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
```

### No Hardcoded Values

- No hardcoded colors, hex codes, oklch values — use CSS variables via Tailwind classes
- No hardcoded user IDs, collection names as raw strings scattered in components
- Define Firestore collection names as constants in `src/lib/constants.js` and import them
- No hardcoded URLs — use environment variables or constants

### Code Standards

- Use **ES6+** syntax always — arrow functions, destructuring, optional chaining, async/await
- No `var` — use `const` and `let` only
- All data fetching lives in **custom hooks** (`src/hooks/`) — never fetch directly inside a component
- All Firebase calls live in **service files** (`src/firebase/`) — never call Firebase SDK directly from a component or page
- Use **meaningful variable and function names** — no single letter variables outside of loops
- Every async function must have a **try/catch** block with proper error handling
- No `console.log` left in production code — remove all debug logs before committing
- Components should do **one thing** — if a component is getting long, break it into smaller components
- Keep files under **300 lines** — if a file exceeds this, it needs to be split

### Git Standards

- Commit messages must be clear and descriptive — e.g. `feat: add customer create form` not `update stuff`
- Use prefixes: `feat:`, `fix:`, `refactor:`, `chore:`, `docs:`
- Never commit directly to `main` — always use a feature branch
- `.env`, `node_modules`, and build output (`dist/`) must always be in `.gitignore`

✅ Setup
✅ App Shell
✅ Login / signup + Google auth
✅ Customer Management
✅ Projects
✅ Tasks + Materials + Labor + Cost rollup
✅ Photos

## Current Progress

Last worked on: Tasks — materials, labor, cost rollup complete
Next up: Photos, Search, Dashboard
