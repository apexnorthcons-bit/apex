import { useCallback, useEffect, useState } from "react";
import {
  TASK_STATUS,
  PROJECT_STATUS_CONFIG,
  PROJECT_STATUS,
  ORG_ROLE_CONFIG,
} from "../../lib/constants";
import { Check, X, ChevronLeft, ChevronRight, ChevronDown } from "lucide-react";

// ─── helpers ─────────────────────────────────────────────

const initials = (name = "") =>
  name.trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase() || "?";

const photoTime = (p) => (p?.uploadedAt ? new Date(p.uploadedAt).getTime() : 0);

// mirror of taskSortKey in firebase/firestore.js — hand order wins, else creation time
const seqKey = (t) =>
  typeof t.order === "number" ? t.order : (t?.createdAt?.seconds ?? 0) * 1000;

const shortDate = (ms) =>
  ms ? new Date(ms).toLocaleDateString(undefined, { month: "short", day: "numeric" }) : "";

// status → colour, matching the task badges used elsewhere in the app
const NODE_CLS = {
  [TASK_STATUS.DONE]: "border-green-500 bg-green-500 text-white",
  [TASK_STATUS.IN_PROGRESS]: "border-blue-500 bg-blue-500 text-white",
  [TASK_STATUS.TODO]: "border-border bg-background",
};
const RAIL_CLS = {
  [TASK_STATUS.DONE]: "bg-green-500",
  [TASK_STATUS.IN_PROGRESS]: "bg-blue-500",
  [TASK_STATUS.TODO]: "bg-border",
};
const STEP_LABEL = {
  [TASK_STATUS.DONE]: "Done",
  [TASK_STATUS.IN_PROGRESS]: "In progress",
  [TASK_STATUS.TODO]: "Not started",
};

const UPCOMING_CAP = 6;

// ─── donut chart ─────────────────────────────────────────

const Donut = ({ segments, size = 168, stroke = 16 }) => {
  const [ready, setReady] = useState(false);
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;

  useEffect(() => {
    const id = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const arcs = segments.reduce((arr, s) => {
    const start = arr.length ? arr[arr.length - 1].end : 0;
    const len = ready ? s.value * c : 0;
    arr.push({ ...s, len, start, end: start + len });
    return arr;
  }, []);

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="stroke-muted" />
      {arcs.map((a, i) => (
        <circle
          key={i}
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeDasharray={`${a.len} ${c - a.len}`}
          strokeDashoffset={-a.start}
          className={`${a.className} transition-[stroke-dasharray,stroke-dashoffset] duration-700 ease-out motion-reduce:transition-none`}
        />
      ))}
    </svg>
  );
};

// ─── lightbox ────────────────────────────────────────────

const Lightbox = ({ photos, index, onClose, onIndex }) => {
  const prev = useCallback(
    () => onIndex((index - 1 + photos.length) % photos.length),
    [index, photos.length, onIndex]
  );
  const next = useCallback(
    () => onIndex((index + 1) % photos.length),
    [index, photos.length, onIndex]
  );

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft") prev();
      if (e.key === "ArrowRight") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, prev, next]);

  const photo = photos[index];
  if (!photo) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4" onClick={onClose}>
      <button className="absolute right-4 top-4 text-white/70 hover:text-white" onClick={onClose}>
        <X size={22} />
      </button>
      {photos.length > 1 && (
        <button
          className="absolute left-3 text-white/60 hover:text-white"
          onClick={(e) => { e.stopPropagation(); prev(); }}
        >
          <ChevronLeft size={30} />
        </button>
      )}
      <figure className="flex flex-col items-center gap-2" onClick={(e) => e.stopPropagation()}>
        <img
          src={photo.url}
          alt={photo.name || "Site photo"}
          className="max-h-[82vh] max-w-[90vw] rounded object-contain"
        />
        <figcaption className="text-xs text-white/50">
          {shortDate(photoTime(photo))} · {index + 1} / {photos.length}
        </figcaption>
      </figure>
      {photos.length > 1 && (
        <button
          className="absolute right-3 text-white/60 hover:text-white"
          onClick={(e) => { e.stopPropagation(); next(); }}
        >
          <ChevronRight size={30} />
        </button>
      )}
    </div>
  );
};

// ─── section wrapper ─────────────────────────────────────

const Section = ({ title, aside, children }) => (
  <section className="border-t border-border pt-6">
    <div className="mb-4 flex items-baseline justify-between">
      <h2 className="text-sm font-semibold text-foreground">{title}</h2>
      {aside && <span className="text-xs text-muted-foreground">{aside}</span>}
    </div>
    {children}
  </section>
);

// ─── milestone rail (compact, git-log style) ─────────────

const RailNode = ({ cls, children }) => (
  <span
    className={`relative z-10 flex size-4.5 shrink-0 items-center justify-center rounded-full border-2 ${cls}`}
  >
    {children}
  </span>
);

const RailRow = ({ rail, last, children }) => (
  <li className="relative flex gap-3.5 pb-3.5 last:pb-0">
    {!last && <span className={`absolute left-2 top-5 bottom-0 w-0.5 ${rail}`} />}
    {children}
  </li>
);

const MilestoneRail = ({ sequence }) => {
  const [expanded, setExpanded] = useState(false);

  const doneTasks = sequence.filter((t) => t.status === TASK_STATUS.DONE);
  const activeTasks = sequence.filter((t) => t.status !== TASK_STATUS.DONE);
  const canCollapse = doneTasks.length > 2 || activeTasks.length > UPCOMING_CAP;
  const collapsed = canCollapse && !expanded;

  // Build the ordered list of rows to render
  const rows = [];
  if (!collapsed) {
    sequence.forEach((t) => rows.push({ kind: "task", task: t }));
  } else {
    if (doneTasks.length) rows.push({ kind: "doneSummary", count: doneTasks.length });
    activeTasks.slice(0, UPCOMING_CAP).forEach((t) => rows.push({ kind: "task", task: t }));
    const hidden = activeTasks.length - UPCOMING_CAP;
    if (hidden > 0) rows.push({ kind: "more", count: hidden });
  }

  return (
    <>
      <ol>
        {rows.map((row, i) => {
          const last = i === rows.length - 1;

          if (row.kind === "doneSummary") {
            return (
              <RailRow key="done-summary" rail={RAIL_CLS[TASK_STATUS.DONE]} last={last}>
                <RailNode cls={NODE_CLS[TASK_STATUS.DONE]}>
                  <Check size={10} strokeWidth={3} />
                </RailNode>
                <button
                  onClick={() => setExpanded(true)}
                  className="-mt-0.5 flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
                >
                  {row.count} steps completed
                  <ChevronDown size={13} />
                </button>
              </RailRow>
            );
          }

          if (row.kind === "more") {
            return (
              <RailRow key="more" rail={RAIL_CLS[TASK_STATUS.TODO]} last={last}>
                <RailNode cls={NODE_CLS[TASK_STATUS.TODO]} />
                <button
                  onClick={() => setExpanded(true)}
                  className="-mt-0.5 text-sm text-muted-foreground hover:text-foreground"
                >
                  + {row.count} more {row.count === 1 ? "task" : "tasks"}
                </button>
              </RailRow>
            );
          }

          const t = row.task;
          const st = t.status || TASK_STATUS.TODO;
          const isDone = st === TASK_STATUS.DONE;
          const isDoing = st === TASK_STATUS.IN_PROGRESS;

          return (
            <RailRow key={t.id} rail={RAIL_CLS[st]} last={last}>
              <RailNode cls={NODE_CLS[st]}>
                {isDone && <Check size={10} strokeWidth={3} />}
                {isDoing && <span className="size-1.5 rounded-full bg-white" />}
              </RailNode>
              <div className="-mt-0.5 min-w-0">
                <p className={`truncate text-sm ${isDone ? "text-muted-foreground" : "font-medium text-foreground"}`}>
                  {t.title}
                </p>
                <p className={`text-xs ${isDoing ? "font-medium text-blue-600 dark:text-blue-400" : "text-muted-foreground"}`}>
                  {STEP_LABEL[st]}
                </p>
              </div>
            </RailRow>
          );
        })}
      </ol>

      {expanded && canCollapse && (
        <button
          onClick={() => setExpanded(false)}
          className="mt-1 text-xs font-medium text-primary hover:underline"
        >
          Collapse
        </button>
      )}
    </>
  );
};

// ─── main ────────────────────────────────────────────────

const ProjectTracker = ({ project, tasks = [], members = [] }) => {
  const [lightbox, setLightbox] = useState(null);

  const status =
    PROJECT_STATUS_CONFIG[project.status] || PROJECT_STATUS_CONFIG[PROJECT_STATUS.DRAFT];

  const total = tasks.length;
  const done = tasks.filter((t) => t.status === TASK_STATUS.DONE).length;
  const doing = tasks.filter((t) => t.status === TASK_STATUS.IN_PROGRESS).length;
  const todo = total - done - doing;
  const percent = total ? Math.round((done / total) * 100) : 0;

  const sequence = [...tasks].sort((a, b) => seqKey(a) - seqKey(b));
  const currentStep = sequence.findIndex((t) => t.status !== TASK_STATUS.DONE);

  const photos = [
    ...(project.photos || []),
    ...tasks.flatMap((t) => t.photos || []),
  ].sort((a, b) => photoTime(b) - photoTime(a));

  const segments = total
    ? [
        { value: done / total, className: "stroke-green-500" },
        { value: doing / total, className: "stroke-blue-500" },
      ]
    : [];

  const legend = [
    { label: "Done", n: done, dot: "bg-green-500" },
    { label: "In progress", n: doing, dot: "bg-blue-500" },
    { label: "Not started", n: todo, dot: "bg-muted-foreground/25" },
  ];

  return (
    <div>
      {/* ── Header ─────────────────────────────────────── */}
      <header className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-[1.7rem]">
            {project.title}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {[project.customerName, project.address].filter(Boolean).join("  ·  ") || "—"}
          </p>
          {(project.startDate || project.endDate) && (
            <p className="mt-0.5 text-xs text-muted-foreground">
              {project.startDate || "—"} → {project.endDate || "—"}
            </p>
          )}
        </div>
        <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${status.className}`}>
          {status.label}
        </span>
      </header>

      {/* ── Overview chart ─────────────────────────────── */}
      <div className="mt-6 flex flex-col items-center gap-6 rounded-2xl border border-border bg-muted/20 p-6 sm:flex-row sm:gap-8 sm:p-8">
        <div className="relative shrink-0" style={{ width: 168, height: 168 }}>
          <Donut segments={segments} />
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-3xl font-bold tabular-nums text-foreground">{percent}%</span>
            <span className="text-xs text-muted-foreground">complete</span>
          </div>
        </div>

        <div className="w-full space-y-2.5">
          <p className="text-sm font-medium text-foreground">
            {total === 0
              ? "No tasks scheduled yet"
              : done === total
              ? "All work complete"
              : `${done} of ${total} tasks done`}
          </p>
          {legend.map((l) => (
            <div key={l.label} className="flex items-center gap-2.5 text-sm">
              <span className={`size-2.5 rounded-full ${l.dot}`} />
              <span className="flex-1 text-muted-foreground">{l.label}</span>
              <span className="font-medium tabular-nums text-foreground">{l.n}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ── Milestones ─────────────────────────────────── */}
      <Section
        title="Milestones"
        aside={
          total && currentStep >= 0
            ? `Step ${currentStep + 1} of ${total}`
            : total
            ? "All complete"
            : null
        }
      >
        {total === 0 ? (
          <p className="text-sm text-muted-foreground">
            The work plan will appear here once your contractor adds it.
          </p>
        ) : (
          <MilestoneRail sequence={sequence} />
        )}
      </Section>

      {/* ── Site photos ────────────────────────────────── */}
      {photos.length > 0 && (
        <Section title="Site photos" aside={`${photos.length} · newest first`}>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {photos.slice(0, 12).map((p, i) => (
              <figure key={p.path || i} className="space-y-1">
                <button
                  onClick={() => setLightbox(i)}
                  className="block w-full overflow-hidden rounded-lg bg-muted"
                >
                  <img
                    src={p.url}
                    alt={p.name || "Site photo"}
                    loading="lazy"
                    className="aspect-4/3 w-full object-cover transition-transform duration-300 hover:scale-[1.03]"
                  />
                </button>
                <figcaption className="text-[11px] text-muted-foreground">
                  {shortDate(photoTime(p)) || "Undated"}
                </figcaption>
              </figure>
            ))}
          </div>
          {photos.length > 12 && (
            <button
              onClick={() => setLightbox(12)}
              className="mt-3 text-xs font-medium text-primary hover:underline"
            >
              View all {photos.length} photos
            </button>
          )}
        </Section>
      )}

      {/* ── Project team ───────────────────────────────── */}
      {members.length > 0 && (
        <Section title="Project team">
          <div className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
            {members.map((m) => {
              const roleCfg = ORG_ROLE_CONFIG[m.role];
              return (
                <div key={m.id} className="flex items-center gap-3">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                    {initials(m.name)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">
                      {m.name || "Team member"}
                    </p>
                    {roleCfg && <p className="text-xs text-muted-foreground">{roleCfg.label}</p>}
                  </div>
                </div>
              );
            })}
          </div>
        </Section>
      )}

      {lightbox !== null && (
        <Lightbox
          photos={photos}
          index={lightbox}
          onClose={() => setLightbox(null)}
          onIndex={setLightbox}
        />
      )}
    </div>
  );
};

export default ProjectTracker;
