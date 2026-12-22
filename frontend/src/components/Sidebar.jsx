import { useEffect, useState } from "react";
import { useChatStore } from "../store/useChatStore";
import { useAuthStore } from "../store/useAuthStore";
import SidebarSkeleton from "./skeletons/SidebarSkeleton";
import { MessageSquarePlus, Users } from "lucide-react";
import NewChatModal from "./NewChatModal";

const Sidebar = () => {
  const { getUsers, users, selectedUser, setSelectedUser, isUsersLoading } = useChatStore();
  const presence = useAuthStore(state => state.presence);
  const [newChat, setNewChat] = useState(false);

  useEffect(() => { getUsers(); }, [getUsers]);

  return (
    <aside className={`h-full w-full lg:w-80 shrink-0 border-r border-base-300 flex flex-col ${selectedUser ? "hidden lg:flex" : ""}`}>
      <div className="border-b border-base-300 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-semibold"><Users size={22} /> Chats</div>
          <button className="btn btn-primary btn-sm" onClick={() => setNewChat(true)}><MessageSquarePlus size={18} /> New chat</button>
        </div>
      </div>
      <div className="overflow-y-auto flex-1 py-2">
        {isUsersLoading && users.length === 0 ? <SidebarSkeleton /> : users.map(user => {
          const online = presence[user._id] ?? user.online;
          const last = user.lastMessage;
          return (
            <button key={user._id} onClick={() => setSelectedUser(user)}
              className={`w-full p-3 flex items-center gap-3 text-left hover:bg-base-300 ${selectedUser?._id === user._id ? "bg-base-300" : ""}`}>
              <div className="relative shrink-0">
                <img src={user.profilePic || "/avatar.png"} alt="" className="size-12 rounded-full object-cover" />
                <span title={online ? "Online" : "Offline"} aria-label={online ? "Online" : "Offline"}
                  className={`absolute bottom-0 right-0 size-3 rounded-full ring-2 ring-base-100 ${online ? "bg-green-500" : "bg-zinc-400"}`} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex justify-between gap-2 items-center">
                  <span className="font-medium truncate">{user.fullName}</span>
                  <time className="text-xs opacity-60 shrink-0">{new Date(last.createdAt).toLocaleDateString() === new Date().toLocaleDateString()
                    ? new Date(last.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
                    : new Date(last.createdAt).toLocaleDateString()}</time>
                </div>
                <p className="text-sm opacity-65 truncate">{last.text || (last.image ? "Photo" : "Message")}</p>
              </div>
            </button>
          );
        })}
        {!isUsersLoading && users.length === 0 && <p className="text-center opacity-60 p-6">No conversations yet. Start a new chat.</p>}
      </div>
      {newChat && <NewChatModal onClose={() => setNewChat(false)} />}
    </aside>
  );
};

export default Sidebar;
