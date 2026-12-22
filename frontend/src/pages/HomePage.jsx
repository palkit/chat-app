import { useEffect, useState } from "react";
import { useChatStore } from "../store/useChatStore";
import Sidebar from "../components/Sidebar";
import NoChatSelected from "../components/NoChatSelected";
import ChatContainer from "../components/ChatContainer";
import NewChatModal from "../components/NewChatModal";

const HomePage = () => {
  const { selectedUser, setSelectedUser } = useChatStore();
  const [newChat, setNewChat] = useState(false);
  useEffect(() => () => setSelectedUser(null), [setSelectedUser]);

  return (
    <main className="workspace-page">
      <div className={`workspace ${selectedUser ? "has-conversation" : ""}`}>
        <Sidebar onNewChat={() => setNewChat(true)} />
        {selectedUser ? <ChatContainer /> : <NoChatSelected onNewChat={() => setNewChat(true)} />}
      </div>
      {newChat && <NewChatModal onClose={() => setNewChat(false)} />}
    </main>
  );
};
export default HomePage;
