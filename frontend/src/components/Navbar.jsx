import { Link, NavLink } from "react-router-dom";
import { useState } from "react";
import { LogOut, Settings2, UserRound } from "lucide-react";
import { useAuthStore } from "../store/useAuthStore";
import { useChatStore } from "../store/useChatStore";
import BrandMark from "./BrandMark";
import WorkspaceRail from "./WorkspaceRail";
import LogoutDialog from "./LogoutDialog";

const Navbar = () => {
  const { logout, authUser } = useAuthStore();
  const [confirmLogout, setConfirmLogout] = useState(false);
  const hasRail = Boolean(authUser);
  const unread = useChatStore(state => state.users.reduce((sum, user) => sum + (user.unreadCount || 0), 0));

  return (
    <>
    {hasRail && <WorkspaceRail onLogout={() => setConfirmLogout(true)} />}
    <header className={`app-nav ${hasRail ? "rail-mobile-nav" : ""}`}>
      <div className="app-nav-inner">
        <Link to="/" className="brand" aria-label={unread ? `Chatty home, ${unread} unread messages` : "Chatty home"}>
          <span className="brand-mark"><BrandMark />{unread > 0 && <span className="nav-unread" aria-hidden="true">{unread > 99 ? "99+" : unread}</span>}</span>
          <span className="brand-name">Chatty<span className="brand-dot">.</span></span>
        </Link>
        <span className="nav-divider" />
        <span className="nav-caption">Messaging workspace</span>
        <nav className="nav-actions" aria-label="Main navigation">
          <NavLink to="/settings" className={({ isActive }) => `nav-action ${isActive ? "is-active" : ""}`} aria-label="Settings" title="Settings">
            <Settings2 size={19} /><span>Settings</span>
          </NavLink>
          {authUser && <>
            <NavLink to="/profile" className={({ isActive }) => `nav-action ${isActive ? "is-active" : ""}`} aria-label="Profile" title="Profile">
              <UserRound size={19} /><span>Profile</span>
            </NavLink>
            <span className="nav-divider nav-action-divider" />
            <button className="nav-action logout-action" onClick={() => setConfirmLogout(true)} aria-label="Log out" title="Log out">
              <LogOut size={18} /><span>Log out</span>
            </button>
          </>}
        </nav>
      </div>
    </header>
    {confirmLogout && <LogoutDialog onClose={() => setConfirmLogout(false)} onConfirm={logout} />}
    </>
  );
};

export default Navbar;
