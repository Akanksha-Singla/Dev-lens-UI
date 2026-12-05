import { Code2, LogOut, Menu, Moon, Sun } from "lucide-react";
import { useState } from "react";
import { useAuth } from "../context/AuthContext";

interface Props {
  theme: "light" | "dark";
  onToggleTheme: () => void;
  onMenu: () => void;
}

function Navbar({ theme, onToggleTheme, onMenu }: Props) {
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  const initials = user?.githubUsername?.slice(0, 1).toUpperCase() || "?";

  return (
    <header className="topbar">
      <div className="brand-lockup">
        <button className="icon-button mobile-menu" aria-label="Open navigation" onClick={onMenu}>
          <Menu size={19} />
        </button>
        <span className="brand-mark"><Code2 size={19} strokeWidth={2.4} /></span>
        <span className="brand-name">devlens<span className="brand-period">.</span></span>
        <span className="brand-divider" />
        <span className="brand-caption">CODE INTELLIGENCE</span>
      </div>
      <div className="topbar-actions">
        <span className="workspace-label"><span className="live-dot" /> Workspace</span>
        <button className="icon-button" aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`} title={`Switch to ${theme === "light" ? "dark" : "light"} mode`} onClick={onToggleTheme}>
          {theme === "light" ? <Moon size={18} /> : <Sun size={18} />}
        </button>
        <div className="user-menu">
          <button
            className="avatar user-menu-trigger"
            type="button"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {user?.avatarUrl ? <img src={user.avatarUrl} alt="" /> : initials}
          </button>
          {menuOpen && (
            <div className="user-menu-panel" role="menu">
              <div className="user-menu-meta">
                <strong>{user?.githubUsername}</strong>
                <small>Signed in via GitHub</small>
              </div>
              <button
                className="user-menu-item"
                type="button"
                role="menuitem"
                onClick={() => void logout().then(() => { setMenuOpen(false); window.location.href = "/login"; })}
              >
                <LogOut size={15} />
                Log out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export default Navbar;