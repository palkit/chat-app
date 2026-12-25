import { create } from "zustand";
import toast from "react-hot-toast";
import { axiosInstance } from "../lib/axios";
import { useAuthStore } from "./useAuthStore";

let usersRequest = 0;
let messagesRequest = 0;
let olderMessagesRequest = 0;

export const useChatStore = create((set, get) => ({
  messages: [],
  users: [],
  selectedUser: null,
  isUsersLoading: false,
  usersLoadState: "idle",
  isMessagesLoading: false,
  isLoadingOlderMessages: false,
  hasMoreMessages: false,

  getUsers: async () => {
    const request = ++usersRequest;
    set({
      isUsersLoading: true,
      usersLoadState: get().usersLoadState === "ready" ? "ready" : "loading",
    });
    try {
      const res = await axiosInstance.get("/messages/users");
      if (request !== usersRequest) return;
      const selected = get().selectedUser;
      const refreshed = res.data.find((user) => user._id === selected?._id);
      set({
        users: res.data,
        usersLoadState: "ready",
        ...(refreshed
          ? { selectedUser: { ...selected, online: refreshed.online } }
          : {}),
      });
      useAuthStore.setState((state) => ({
        presence: {
          ...state.presence,
          ...Object.fromEntries(res.data.map((user) => [user._id, Boolean(user.online)])),
        },
      }));
    } catch (error) {
      if (request !== usersRequest) return;
      if (get().usersLoadState !== "ready") set({ usersLoadState: "error" });
      toast.error(
        error.response?.data?.message || "Could not load conversations",
      );
    } finally {
      if (request === usersRequest) set({ isUsersLoading: false });
    }
  },

  getMessages: async (userId) => {
    const request = ++messagesRequest;
    olderMessagesRequest++;
    set({
      isMessagesLoading: get().messages.length === 0,
      isLoadingOlderMessages: false,
    });
    try {
      const res = await axiosInstance.get(`/messages/${userId}`, { params: { limit: 40 } });
      if (request === messagesRequest && get().selectedUser?._id === userId) {
        const live = get().messages;
        const messages = res.data.messages || [];
        set({
          messages: [
            ...messages,
            ...live.filter((m) => !messages.some((r) => r._id === m._id)),
          ],
          hasMoreMessages: Boolean(res.data.hasMore),
        });
      }
    } catch (error) {
      if (request === messagesRequest && get().selectedUser?._id === userId)
        toast.error(error.response?.data?.message || "Could not load messages");
    } finally {
      if (request === messagesRequest && get().selectedUser?._id === userId)
        set({ isMessagesLoading: false });
    }
  },

  getOlderMessages: async (userId, beforeId) => {
    if (!userId || !beforeId || get().isLoadingOlderMessages || !get().hasMoreMessages) return false;
    const request = ++olderMessagesRequest;
    const parentRequest = messagesRequest;
    set({ isLoadingOlderMessages: true });
    try {
      const res = await axiosInstance.get(`/messages/${userId}`, {
        params: { before: beforeId, limit: 40 },
      });
      if (request !== olderMessagesRequest || parentRequest !== messagesRequest || get().selectedUser?._id !== userId) return false;
      const older = res.data.messages || [];
      const existing = get().messages;
      const existingIds = new Set(existing.map((message) => message._id));
      const uniqueOlder = older.filter((message) => !existingIds.has(message._id));
      set({
        messages: [...uniqueOlder, ...existing],
        hasMoreMessages: Boolean(res.data.hasMore),
        isLoadingOlderMessages: false,
      });
      return uniqueOlder.length > 0;
    } catch (error) {
      if (request === olderMessagesRequest && get().selectedUser?._id === userId) {
        toast.error(error.response?.data?.message || "Could not load older messages");
      }
      return false;
    } finally {
      if (request === olderMessagesRequest) set({ isLoadingOlderMessages: false });
    }
  },

  sendMessage: async (messageData) => {
    const selectedUser = get().selectedUser;
    if (!selectedUser) throw new Error("No recipient");
    try {
      const res = await axiosInstance.post(
        `/messages/send/${selectedUser._id}`,
        messageData,
      );
      if (get().selectedUser?._id === selectedUser._id)
        get().appendMessage(res.data);
      void get().getUsers();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not send message");
      throw error;
    }
  },

  appendMessage: (message) => {
    const messages = get().messages;
    if (!messages.some((m) => m._id === message._id))
      set({ messages: [...messages, message] });
  },

  receiveMessage: (message) => {
    const selectedId = get().selectedUser?._id;
    const myId = useAuthStore.getState().authUser?._id;
    if (!myId) return;
    const incoming = message.receiverId === myId;
    const peerId = incoming ? message.senderId : message.receiverId;
    set(state => ({ users: state.users.map(user => user._id === peerId ? {
      ...user,
      lastMessage: message,
      unreadCount: (user.unreadCount || 0) + (incoming && user.lastMessage?._id !== message._id ? 1 : 0),
    } : user) }));
    if (
      selectedId &&
      (selectedId === message.senderId || selectedId === message.receiverId)
    )
      get().appendMessage(message);
    void get().getUsers();
  },

  markRead: async (userId, throughId) => {
    try {
      await axiosInstance.post(`/messages/read/${userId}`, { throughId });
      void get().getUsers();
      return true;
    } catch {
      return false;
    }
  },

  applyReadReceipt: ({ userId, throughId, readAt }) => {
    const myId = useAuthStore.getState().authUser?._id;
    const current = get();
    if (!myId || current.selectedUser?._id !== userId) return;
    const throughIndex = current.messages.findIndex((message) => message._id === throughId);
    if (throughIndex < 0) return;
    const timestamp = readAt || new Date().toISOString();
    set((state) => ({
      messages: state.messages.map((message, index) => (
        index <= throughIndex && message.senderId === myId && message.receiverId === userId && !message.readAt
          ? { ...message, readAt: timestamp }
          : message
      )),
    }));
  },

  setSelectedUser: (selectedUser) => {
    if (get().selectedUser?._id === selectedUser?._id) return;
    messagesRequest++;
    olderMessagesRequest++;
    set({
      selectedUser,
      messages: [],
      isMessagesLoading: Boolean(selectedUser),
      isLoadingOlderMessages: false,
      hasMoreMessages: false,
    });
  },
  reset: () => {
    usersRequest++;
    messagesRequest++;
    olderMessagesRequest++;
    set({
      selectedUser: null,
      messages: [],
      users: [],
      isMessagesLoading: false,
      isLoadingOlderMessages: false,
      hasMoreMessages: false,
      isUsersLoading: false,
      usersLoadState: "idle",
    });
  },
}));
