import { Server } from "socket.io";
import http from "http";
import express from "express";
import { frontendOrigins } from "./config.js";
import { verifySocketToken } from "./socketAuth.js";
import Message from "../models/message.model.js";
import mongoose from "mongoose";

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: frontendOrigins,
    credentials: true,
  },
});

export function getReceiverSocketId(userId) {
  return userSocketMap[String(userId)] ? Array.from(userSocketMap[String(userId)]) : [];
}

export function disconnectUser(userId) {
  for (const socketId of getReceiverSocketId(userId)) {
    io.sockets.sockets.get(socketId)?.disconnect(true);
  }
}

// used to store online users
const userSocketMap = Object.create(null); // {userId: Set<socketId>}
const PRESENCE_IDLE_DELAY_MS = 10_000;

export function isUserOnline(userId) {
  return Boolean(userSocketMap[String(userId)]?.size);
}

async function getPeers(userId) {
  const id = new mongoose.Types.ObjectId(userId);
  const [sent, received] = await Promise.all([
    Message.distinct("receiverId", { senderId: id }),
    Message.distinct("senderId", { receiverId: id }),
  ]);
  return new Set([...sent, ...received].map(String));
}

async function notifyPeers(userId) {
  try {
    const peers = await getPeers(userId);
    const sockets = [...peers].flatMap(getReceiverSocketId);
    if (sockets.length) io.to(sockets).emit("userPresence", { userId, online: isUserOnline(userId) });
  } catch (error) {
    console.error("Presence notification failed:", error.message);
  }
}

async function sendPresenceSnapshot(socket, userId) {
  try {
    const peers = await getPeers(userId);
    for (const peerId of peers) {
      socket.emit("userPresence", { userId: peerId, online: isUserOnline(peerId) });
    }
  } catch (error) {
    console.error("Presence snapshot failed:", error.message);
  }
}

io.use((socket, next) => {
  try {
    socket.data.userId = verifySocketToken(socket.handshake.auth?.token);
    next();
  } catch {
    next(new Error("Unauthorized"));
  }
});

io.on("connection", (socket) => {
  console.log("A user connected", socket.id);

  const userId = socket.data.userId;
  const wasOnline = isUserOnline(userId);
  if (!userSocketMap[userId]) userSocketMap[userId] = new Set();
  userSocketMap[userId].add(socket.id);

  let idleTimer = null;
  socket.on("presence:inactive", () => {
    if (idleTimer) clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      idleTimer = null;
      socket.disconnect(true);
    }, PRESENCE_IDLE_DELAY_MS);
  });
  socket.on("presence:active", () => {
    if (idleTimer) clearTimeout(idleTimer);
    idleTimer = null;
  });

  if (!wasOnline) void notifyPeers(userId);
  void sendPresenceSnapshot(socket, userId);

  socket.on("disconnect", () => {
    console.log("A user disconnected", socket.id);
    if (idleTimer) clearTimeout(idleTimer);
    userSocketMap[userId]?.delete(socket.id);
    if (!userSocketMap[userId]?.size) {
      delete userSocketMap[userId];
      void notifyPeers(userId);
    }
  });
});

export { io, app, server };
