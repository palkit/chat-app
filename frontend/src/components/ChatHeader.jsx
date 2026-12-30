import { ArrowLeft } from "lucide-react";
import { useAuthStore } from "../store/useAuthStore";
import { useChatStore } from "../store/useChatStore";
import PersonAvatar from "./PersonAvatar";
import { firstName } from "../lib/utils";

const ChatHeader = () => {
  const { selectedUser, setSelectedUser } = useChatStore();
  const { presence } = useAuthStore();
  const online = presence[selectedUser._id] ?? selectedUser.online;
  return (
    <header className="chat-header-bar">
      <button className="icon-button back-button" onClick={() => setSelectedUser(null)} aria-label="Back to conversations"><ArrowLeft size={20} /></button>
      <PersonAvatar person={selectedUser} online={Boolean(online)} />
      <div className="min-w-0">
        <h2 className="chat-person-name">{firstName(selectedUser.fullName)}</h2>
        <p className="chat-status">{online ? "Online" : "Offline"}</p>
      </div>
    </header>
  );
};
export default ChatHeader;
