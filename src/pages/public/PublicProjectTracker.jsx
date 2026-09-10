import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { getPublicProject } from "../../firebase/publicShare";
import ProjectTracker from "../../components/projects/ProjectTracker";
import { Loader2, AlertCircle, Hammer } from "lucide-react";

const PublicProjectTracker = () => {
  const { token } = useParams();
  const [state, setState] = useState({ status: "loading", data: null });

  useEffect(() => {
    let cancelled = false;
    getPublicProject(token)
      .then((data) => {
        if (cancelled) return;
        setState(data ? { status: "ready", data } : { status: "missing", data: null });
      })
      .catch(() => {
        if (!cancelled) setState({ status: "error", data: null });
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-2xl items-center gap-1.5 px-5 py-3.5">
          <span className="flex size-5 items-center justify-center rounded bg-primary text-primary-foreground">
            <Hammer size={11} />
          </span>
          <span className="text-sm font-semibold text-foreground">HomeFix Toronto</span>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-5 py-10">
        {state.status === "loading" && (
          <div className="flex items-center gap-2 text-muted-foreground">
            <Loader2 size={16} className="animate-spin" />
            <span className="text-sm">Loading project…</span>
          </div>
        )}

        {(state.status === "missing" || state.status === "error") && (
          <div className="flex items-start gap-3 rounded-2xl border border-border bg-card p-5 text-muted-foreground">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <div>
              <p className="text-sm font-medium text-foreground">This link isn’t available</p>
              <p className="text-sm">
                The share link may have been turned off or is incorrect. Ask your contractor for an
                up-to-date link.
              </p>
            </div>
          </div>
        )}

        {state.status === "ready" && (
          <ProjectTracker
            project={state.data.project}
            tasks={state.data.tasks}
            members={state.data.members}
          />
        )}
      </main>

      <footer className="mx-auto max-w-2xl border-t border-border px-5 py-6 text-xs text-muted-foreground">
        Shared with you by your contractor.
      </footer>
    </div>
  );
};

export default PublicProjectTracker;
