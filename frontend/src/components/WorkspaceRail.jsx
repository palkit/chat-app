import { Link, NavLink } from "react-router-dom";
import { LogOut, MessagesSquare, Settings2, UserRound } from "lucide-react";
import BrandMark from "./BrandMark";
import { useChatStore } from "../store/useChatStore";

const WorkspaceRail = ({ onLogout }) => {
  const unread = useChatStore(state => state.users.reduce((sum, user) => sum + (user.unreadCount || 0), 0));
  return (
  <aside className="workspace-rail" aria-label="Workspace navigation">
    <Link to="/" className="rail-brand" aria-label="Chatty home" title="Chatty">
      <BrandMark />
    </Link>
    <nav className="rail-links" aria-label="Workspace">
      <NavLink to="/" end className={({ isActive }) => `rail-link ${isActive ? "active" : ""}`} aria-label={unread ? `Messages, ${unread} unread` : "Messages"} data-tooltip="Messages">
        <MessagesSquare size={21} />
        {unread > 0 && <span className="nav-unread" aria-hidden="true">{unread > 99 ? "99+" : unread}</span>}
      </NavLink>
      <NavLink to="/settings" className={({ isActive }) => `rail-link ${isActive ? "active" : ""}`} aria-label="Settings" data-tooltip="Settings">
        <Settings2 size={21} />
      </NavLink>
      <NavLink to="/profile" className={({ isActive }) => `rail-link ${isActive ? "active" : ""}`} aria-label="Profile" data-tooltip="Profile">
        <UserRound size={21} />
      </NavLink>
    </nav>
    <div className="rail-bottom">
      <button className="rail-link" onClick={onLogout} aria-label="Log out" data-tooltip="Log out"><LogOut size={20} /></button>
    </div>
  </aside>
  );
};
export default WorkspaceRail;
