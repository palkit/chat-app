import Navbar from "./components/Navbar";

import HomePage from "./pages/HomePage";
import SignUpPage from "./pages/SignUpPage";
import LoginPage from "./pages/LoginPage";
import SettingsPage from "./pages/SettingsPage";
import ProfilePage from "./pages/ProfilePage";

import { Routes, Route, Navigate } from "react-router-dom";
import { useAuthStore } from "./store/useAuthStore";
import { useChatStore } from "./store/useChatStore";
import { useThemeStore } from "./store/useThemeStore";
import { useEffect } from "react";

import BrandMark from "./components/BrandMark";
import { Toaster } from "react-hot-toast";

const PRESENCE_IDLE_DELAY_MS = 10_000;

const App = () => {
  const { authUser, checkAuth, isCheckingAuth } = useAuthStore();
  const socket = useAuthStore(state => state.socket);
  const receiveMessage = useChatStore(state => state.receiveMessage);
  const applyReadReceipt = useChatStore(state => state.applyReadReceipt);
  const getUsers = useChatStore(state => state.getUsers);
  const reset = useChatStore(state => state.reset);
  const { theme } = useThemeStore();

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  useEffect(() => {
    if (!authUser) return;
    let inactiveTimer = null;

    const clearInactiveTimer = () => {
      if (inactiveTimer !== null) {
        window.clearTimeout(inactiveTimer);
        inactiveTimer = null;
      }
    };

    const scheduleDisconnect = () => {
      if (inactiveTimer !== null) return;
      useAuthStore.getState().socket?.emit("presence:inactive");
      inactiveTimer = window.setTimeout(() => {
        inactiveTimer = null;
        if (document.visibilityState !== "visible" || !document.hasFocus()) {
          useAuthStore.getState().disconnectSocket();
        }
      }, PRESENCE_IDLE_DELAY_MS);
    };

    const reconnectIfActive = () => {
      if (document.visibilityState !== "visible" || !document.hasFocus()) {
        scheduleDisconnect();
        return;
      }
      clearInactiveTimer();
      const authStore = useAuthStore.getState();
      if (authStore.socket?.connected) authStore.socket.emit("presence:active");
      authStore.connectSocket();
    };

    document.addEventListener("visibilitychange", reconnectIfActive);
    window.addEventListener("blur", scheduleDisconnect);
    window.addEventListener("focus", reconnectIfActive);
    reconnectIfActive();

    return () => {
      clearInactiveTimer();
      document.removeEventListener("visibilitychange", reconnectIfActive);
      window.removeEventListener("blur", scheduleDisconnect);
      window.removeEventListener("focus", reconnectIfActive);
    };
  }, [authUser?._id]);

  useEffect(() => {
    if (!authUser) reset();
  }, [authUser, reset]);

  useEffect(() => {
    if (!socket) return;
    const onRead = (receipt) => {
      applyReadReceipt(receipt);
      void getUsers();
    };
    const onConnect = () => {
      void getUsers();
      const id = useChatStore.getState().selectedUser?._id;
      if (id) void useChatStore.getState().getMessages(id);
    };
    socket.on("newMessage", receiveMessage);
    socket.on("messagesRead", onRead);
    socket.on("connect", onConnect);
    if (socket.connected) onConnect();
    return () => {
      socket.off("newMessage", receiveMessage);
      socket.off("messagesRead", onRead);
      socket.off("connect", onConnect);
    };
  }, [socket, receiveMessage, applyReadReceipt, getUsers]);

  if (isCheckingAuth && !authUser)
    return (
      <div className="app-loading" data-theme={theme} role="status" aria-label="Loading Chatty">
        <div className="app-loading-content" aria-hidden="true">
          <span className="app-loading-mark"><BrandMark /></span>
          <span className="app-loading-dots"><i /><i /><i /></span>
        </div>
      </div>
    );

  return (
    <div data-theme={theme} data-ui-version="v2" data-rail={Boolean(authUser)}>
      <Navbar />

      <div className="app-content">
        <Routes>
          <Route path="/" element={authUser ? <HomePage /> : <Navigate to="/login" />} />
          <Route path="/signup" element={!authUser ? <SignUpPage /> : <Navigate to="/" />} />
          <Route path="/login" element={!authUser ? <LoginPage /> : <Navigate to="/" />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/profile" element={authUser ? <ProfilePage /> : <Navigate to="/login" />} />
        </Routes>
      </div>

      <Toaster />
    </div>
  );
};
export default App;
