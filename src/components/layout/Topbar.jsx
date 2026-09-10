import { useState, useRef, useEffect } from "react";
import { useAuth } from "../../context/AuthContext";
import { useNavigate } from "react-router-dom";
import SearchBar from "./SearchBar";
import NotificationBell from "./NotificationBell";
import { Menu, Sun, Moon, LogOut, UserCircle } from "lucide-react";
import { Button } from "../ui/button";
import useTheme from "../../hooks/useTheme";
import { logOut } from "../../firebase/auth";

const Topbar = ({ onMenuClick }) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { theme, toggleTheme, colorTheme, setColorTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handler = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleSignOut = async () => {
    setOpen(false);
    await logOut();
  };

  return (
    <header className="h-14 border-b border-border bg-background flex items-center gap-2 px-4 md:px-6">
      {/* Hamburger — mobile only */}
      <Button
        variant="ghost"
        size="icon"
        className="md:hidden shrink-0"
        onClick={onMenuClick}
      >
        <Menu size={20} />
      </Button>

      {/* Search takes remaining space */}
      <div className="flex-1">
        <SearchBar />
      </div>

      {/* Notification bell + theme toggle + user info */}
      <div className="flex items-center gap-2 shrink-0">
        <NotificationBell />
        <Button variant="ghost" size="icon" onClick={toggleTheme}>
          {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
        </Button>
        <div className="hidden sm:block text-sm text-muted-foreground">
          {user?.displayName || user?.email}
        </div>
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setOpen((v) => !v)}
            className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-xs font-bold cursor-pointer focus:outline-none focus:ring-2 focus:ring-ring"
          >
            {(user?.displayName || user?.email || "U")[0].toUpperCase()}
          </button>
          {open && (
            <div className="absolute right-0 mt-2 w-52 rounded-md border border-border bg-background shadow-lg z-50">
              <div className="px-3 py-2 border-b border-border">
                <p className="text-sm font-medium truncate">{user?.displayName || "User"}</p>
                <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
              </div>
              <div className="px-3 py-2 border-b border-border">
                <p className="text-xs text-muted-foreground mb-2">Color theme</p>
                <div className="flex items-center gap-2">
                  {[
                    { id: "default", label: "Yellow", color: "#c9a227" },
                    { id: "green",   label: "Green",  color: "#4a9a3f" },
                    { id: "blue",    label: "Blue",   color: "#3b5fe2" },
                  ].map(({ id, label, color }) => (
                    <button
                      key={id}
                      title={label}
                      onClick={() => setColorTheme(id)}
                      className="w-6 h-6 rounded-full border-2 transition-all"
                      style={{
                        backgroundColor: color,
                        borderColor: colorTheme === id ? color : "transparent",
                        outline: colorTheme === id ? `2px solid ${color}` : "none",
                        outlineOffset: "2px",
                      }}
                    />
                  ))}
                </div>
              </div>
              <button
                onClick={() => { setOpen(false); navigate("/profile"); }}
                className="flex items-center gap-2 w-full px-3 py-2 text-sm text-foreground hover:bg-accent"
              >
                <UserCircle size={14} />
                Profile
              </button>
              <button
                onClick={handleSignOut}
                className="flex items-center gap-2 w-full px-3 py-2 text-sm text-destructive hover:bg-destructive/10 hover:text-destructive rounded-b-md"
              >
                <LogOut size={14} />
                Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Topbar;
