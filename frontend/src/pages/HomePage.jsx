import { useEffect } from "react";
import { useAuthStore } from "../store/useAuthStore";
import { useChatStore } from "../store/useChatStore";

import Sidebar from "../components/Sidebar";
import NoChatSelected from "../components/NoChatSelected";
import ChatContainer from "../components/ChatContainer";

const HomePage = () => {
  const { selectedUser, receiveMessage, reset, getUsers } = useChatStore();
  const socket = useAuthStore(state => state.socket);
  useEffect(() => {
    if (!socket) return;
    socket.on("newMessage", receiveMessage);
    const onConnect = () => {
      void getUsers();
      const id = useChatStore.getState().selectedUser?._id;
      if (id) void useChatStore.getState().getMessages(id);
    };
    socket.on("connect", onConnect);
    return () => {
      socket.off("newMessage", receiveMessage);
      socket.off("connect", onConnect);
    };
  }, [socket, receiveMessage, getUsers]);
  useEffect(() => () => reset(), [reset]);

  return (
    <div className="h-screen bg-base-200">
      <div className="flex items-center justify-center pt-20 px-4">
        <div className="bg-base-100 rounded-lg shadow-cl w-full max-w-6xl h-[calc(100vh-8rem)]">
          <div className="flex h-full rounded-lg overflow-hidden">
            <Sidebar />

            {!selectedUser ? <NoChatSelected /> : <ChatContainer />}
          </div>
        </div>
      </div>
    </div>
  );
};
export default HomePage;
