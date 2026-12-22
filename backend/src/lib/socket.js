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

// used to store online users
const userSocketMap = Object.create(null); // {userId: Set<socketId>}

export function isUserOnline(userId) {
  return Boolean(userSocketMap[String(userId)]?.size);
}

async function notifyPeers(userId) {
  try {
    const id = new mongoose.Types.ObjectId(userId);
    const [sent, received] = await Promise.all([
      Message.distinct("receiverId", { senderId: id }),
      Message.distinct("senderId", { receiverId: id }),
    ]);
    const peers = new Set([...sent, ...received].map(String));
    const sockets = [...peers].flatMap(getReceiverSocketId);
    if (sockets.length) io.to(sockets).emit("userPresence", { userId, online: isUserOnline(userId) });
  } catch (error) {
    console.error("Presence notification failed:", error.message);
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

  if (!wasOnline) void notifyPeers(userId);

  socket.on("disconnect", () => {
    console.log("A user disconnected", socket.id);
    userSocketMap[userId]?.delete(socket.id);
    if (!userSocketMap[userId]?.size) {
      delete userSocketMap[userId];
      void notifyPeers(userId);
    }
  });
});

export { io, app, server };
