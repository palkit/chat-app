import { create } from "zustand";
import toast from "react-hot-toast";
import { axiosInstance } from "../lib/axios";
import { useAuthStore } from "./useAuthStore";

let usersRequest = 0;
let messagesRequest = 0;

export const useChatStore = create((set, get) => ({
  messages: [],
  users: [],
  selectedUser: null,
  isUsersLoading: false,
  usersLoadState: "idle",
  isMessagesLoading: false,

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
    set({ isMessagesLoading: get().messages.length === 0 });
    try {
      const res = await axiosInstance.get(`/messages/${userId}`);
      if (request === messagesRequest && get().selectedUser?._id === userId) {
        const live = get().messages;
        set({
          messages: [
            ...res.data,
            ...live.filter((m) => !res.data.some((r) => r._id === m._id)),
          ],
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

  setSelectedUser: (selectedUser) => {
    if (get().selectedUser?._id === selectedUser?._id) return;
    messagesRequest++;
    set({ selectedUser, messages: [], isMessagesLoading: Boolean(selectedUser) });
  },
  reset: () => {
    usersRequest++;
    messagesRequest++;
    set({
      selectedUser: null,
      messages: [],
      users: [],
      isMessagesLoading: false,
      isUsersLoading: false,
      usersLoadState: "idle",
    });
  },
}));
