import { useEffect, useState } from "react";
import { useChatStore } from "../store/useChatStore";
import { useAuthStore } from "../store/useAuthStore";
import SidebarSkeleton from "./skeletons/SidebarSkeleton";
import SidebarEmpty from "./SidebarEmpty";
import { Image, MessageSquarePlus, Search } from "lucide-react";
import PersonAvatar from "./PersonAvatar";
import { firstName } from "../lib/utils";

const Sidebar = ({ onNewChat }) => {
  const { getUsers, users, selectedUser, setSelectedUser, usersLoadState } = useChatStore();
  const presence = useAuthStore(state => state.presence);
  const myId = useAuthStore(state => state.authUser?._id);
  const [query, setQuery] = useState("");
  useEffect(() => { void getUsers(); }, [getUsers]);
  const loading = usersLoadState === "idle" || usersLoadState === "loading";
  const filtered = users.filter(user => user.fullName?.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <aside className="chat-sidebar">
      <div className="sidebar-top">
        <div className="sidebar-heading">
          <div>
            <p className="eyebrow">Chatty</p>
            <h1>Messages</h1>
          </div>
          <button className="compose-button" onClick={onNewChat} aria-label="New chat" title="New chat">
            <MessageSquarePlus size={21} />
          </button>
        </div>
        <label className="search-field">
          <Search size={18} />
          <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search conversations" aria-label="Search conversations" />
        </label>
      </div>
      <div className="sidebar-list">
        <div className="list-label"><span>Conversations</span>{!loading && usersLoadState === "ready" && <span className="list-count">{filtered.length}</span>}</div>
        {loading ? <SidebarSkeleton /> : usersLoadState === "error" ? <SidebarEmpty kind="error" onAction={getUsers} />
          : filtered.length === 0 ? <SidebarEmpty kind={query.trim() ? "search" : "empty"} onAction={onNewChat} />
          : filtered.map((user, index) => {
          const online = presence[user._id] ?? user.online;
          const last = user.lastMessage;
          const date = last?.createdAt ? new Date(last.createdAt) : null;
          const unread = user.unreadCount || 0;
          return (
            <button key={user._id} onClick={() => setSelectedUser(user)}
              style={{ "--item-delay": `${Math.min(index, 5) * 35}ms` }}
              className={`conversation-row ${selectedUser?._id === user._id ? "selected" : ""} ${unread ? "has-unread" : ""}`}>
              <PersonAvatar person={user} online={Boolean(online)} />
              <span className="conversation-info">
                <span className="conversation-line">
                  <strong>{firstName(user.fullName)}</strong>
                  {date && <time>{date.toDateString() === new Date().toDateString()
                    ? date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
                    : date.toLocaleDateString([], { month: "short", day: "numeric" })}</time>}
                </span>
                <span className="conversation-bottom">
                  <span className="conversation-preview">
                    {unread > 1 ? `${unread} messages` : <>
                      {myId && last?.senderId === myId && <span className="preview-you">You · </span>}
                      {!last?.text && last?.image && <Image size={14} aria-hidden="true" />}
                      {last?.text || (last?.image ? "Photo" : "Message")}
                    </>}
                  </span>
                  {unread > 0 && <span key={unread} className="unread-badge" aria-label={`${unread} unread messages`}>{unread > 99 ? "99+" : unread}</span>}
                </span>
              </span>
            </button>
          );
        })}

      </div>

    </aside>
  );
};

export default Sidebar;
