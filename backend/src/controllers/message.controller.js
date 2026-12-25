import User from "../models/user.model.js";
import Message from "../models/message.model.js";

import cloudinary from "../lib/cloudinary.js";
import { getReceiverSocketId, io, isUserOnline } from "../lib/socket.js";
import mongoose from "mongoose";

export const getUsersForSidebar = async (req, res) => {
  try {
    res.set("Cache-Control", "private, no-store");
    const myId = req.user._id;
    const rows = await Message.aggregate([
      { $match: { $or: [{ senderId: myId }, { receiverId: myId }] } },
      { $sort: { createdAt: -1, _id: -1 } },
      { $group: {
        _id: { $cond: [{ $eq: ["$senderId", myId] }, "$receiverId", "$senderId"] },
        lastMessage: { $first: "$$ROOT" },
        unreadCount: { $sum: { $cond: [
          { $and: [{ $eq: ["$receiverId", myId] }, { $eq: [{ $type: "$readAt" }, "null"] }] }, 1, 0,
        ] } },
      } },
      { $sort: { "lastMessage.createdAt": -1, "lastMessage._id": -1 } },
      { $lookup: { from: "users", localField: "_id", foreignField: "_id", as: "user" } },
      { $unwind: "$user" },
      { $project: { "user._id": 1, "user.fullName": 1, "user.profilePic": 1, lastMessage: 1, unreadCount: 1 } },
    ]);
    res.json(rows.map(({ user, lastMessage, unreadCount }) => ({ ...user, lastMessage, unreadCount, online: isUserOnline(user._id) })));
  } catch (error) {
    console.error("Error in getUsersForSidebar: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const markMessagesRead = async (req, res) => {
  try {
    const { id } = req.params;
    const { throughId } = req.body;
    if (!mongoose.isValidObjectId(id) || !mongoose.isValidObjectId(throughId))
      return res.status(400).json({ message: "Invalid conversation or message" });
    const conversation = { senderId: id, receiverId: req.user._id };
    const through = await Message.findOne({ ...conversation, _id: throughId }).select("createdAt").lean();
    if (!through) return res.status(404).json({ message: "Message not found" });
    const readAt = new Date();
    const result = await Message.updateMany({
      ...conversation,
      readAt: { $type: "null" },
      $or: [{ createdAt: { $lt: through.createdAt } }, { createdAt: through.createdAt, _id: { $lte: through._id } }],
    }, { $set: { readAt } });
    if (result.modifiedCount) {
      const sockets = getReceiverSocketId(id);
      if (sockets.length) io.to(sockets).emit("messagesRead", {
        userId: String(req.user._id),
        throughId: String(throughId),
        readAt,
      });
    }
    res.json({ ok: true });
  } catch (error) {
    console.error("Error marking messages read:", error.message);
    res.status(500).json({ message: "Could not mark messages read" });
  }
};

export const getMessages = async (req, res) => {
  try {
    const { id: userToChatId } = req.params;
    if (!mongoose.isValidObjectId(userToChatId)) return res.status(400).json({ message: "Invalid user" });
    const myId = req.user._id;
    const limit = Number.isInteger(Number(req.query.limit))
      ? Math.max(10, Math.min(80, Number(req.query.limit)))
      : 40;
    const conversation = {
      $or: [
        { senderId: myId, receiverId: userToChatId },
        { senderId: userToChatId, receiverId: myId },
      ],
    };
    let filter = conversation;

    if (req.query.before) {
      if (!mongoose.isValidObjectId(req.query.before)) return res.status(400).json({ message: "Invalid message cursor" });
      const cursor = await Message.findOne({ $and: [conversation, { _id: req.query.before }] }).select("createdAt").lean();
      if (!cursor) return res.status(404).json({ message: "Message cursor not found" });
      filter = {
        $and: [
          conversation,
          {
            $or: [
              { createdAt: { $lt: cursor.createdAt } },
              { createdAt: cursor.createdAt, _id: { $lt: req.query.before } },
            ],
          },
        ],
      };
    }

    const page = await Message.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .limit(limit + 1);
    const hasMore = page.length > limit;
    const messages = page.slice(0, limit).reverse();

    res.status(200).json({ messages, hasMore });
  } catch (error) {
    console.log("Error in getMessages controller: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const sendMessage = async (req, res) => {
  try {
    const { text, image, imageBatchId, imageBatchIndex, imageBatchSize } = req.body;
    const { id: receiverId } = req.params;
    const senderId = req.user._id;
    if (!mongoose.isValidObjectId(receiverId) || String(senderId) === receiverId ||
        !(await User.exists({ _id: receiverId }))) {
      return res.status(404).json({ message: "Recipient not found" });
    }
    if ((!text || typeof text !== "string" || !text.trim()) && !image) {
      return res.status(400).json({ message: "Message is empty" });
    }

    let imageUrl;
    if (image) {
      // Upload base64 image to cloudinary
      const uploadResponse = await cloudinary.uploader.upload(image);
      imageUrl = uploadResponse.secure_url;
    }

    const newMessage = new Message({
      senderId,
      receiverId,
      text,
      image: imageUrl,
      ...(image && typeof imageBatchId === "string" && imageBatchId.length > 0 && imageBatchId.length <= 80 &&
        Number.isInteger(imageBatchIndex) && Number.isInteger(imageBatchSize) &&
        imageBatchSize >= 4 && imageBatchSize <= 10 && imageBatchIndex >= 0 && imageBatchIndex < imageBatchSize
        ? { imageBatchId, imageBatchIndex, imageBatchSize }
        : {}),
    });

    await newMessage.save();

    const socketIds = [...getReceiverSocketId(receiverId), ...getReceiverSocketId(senderId)];
    if (socketIds.length) {
      io.to(socketIds).emit("newMessage", newMessage);
    }

    res.status(201).json(newMessage);
  } catch (error) {
    console.log("Error in sendMessage controller: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};
