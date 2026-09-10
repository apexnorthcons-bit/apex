import { useRef, useState, useEffect } from "react";
import useNotifications from "../../hooks/useNotifications";
import { Bell, CheckCircle, XCircle } from "lucide-react";
import { Button } from "../ui/button";

const NotificationBell = () => {
  const { pending, unreadCount, loading, accept, decline, clearAll, notifications } = useNotifications();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((v) => !v)}
        className="relative w-9 h-9 flex items-center justify-center rounded-md hover:bg-accent transition-colors"
        aria-label="Notifications"
      >
        <Bell size={18} />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold flex items-center justify-center leading-none">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 rounded-md border border-border bg-background shadow-lg z-50">
          <div className="px-4 py-3 border-b border-border flex items-center justify-between">
            <p className="text-sm font-semibold">Notifications</p>
            {notifications.length > 0 && (
              <button
                onClick={async () => { await clearAll(); setOpen(false); }}
                className="text-xs text-muted-foreground hover:text-destructive transition-colors"
              >
                Clear all
              </button>
            )}
          </div>

          {loading ? (
            <p className="px-4 py-3 text-sm text-muted-foreground">Loading...</p>
          ) : pending.length === 0 ? (
            <p className="px-4 py-3 text-sm text-muted-foreground">No pending notifications.</p>
          ) : (
            <ul className="max-h-80 overflow-y-auto divide-y divide-border">
              {pending.map((n) => (
                <li key={n.id} className="px-4 py-3 space-y-2">
                  <p className="text-sm">
                    <span className="font-medium">{n.addedByName}</span> added you to{" "}
                    <span className="font-medium">{n.projectTitle}</span>
                  </p>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      className="flex-1 gap-1 h-7 text-xs"
                      onClick={async () => { await accept(n); setOpen(false); }}
                    >
                      <CheckCircle size={12} />
                      Accept
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1 gap-1 h-7 text-xs"
                      onClick={async () => { await decline(n); }}
                    >
                      <XCircle size={12} />
                      Decline
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
