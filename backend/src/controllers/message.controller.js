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
      } },
      { $sort: { "lastMessage.createdAt": -1, "lastMessage._id": -1 } },
      { $lookup: { from: "users", localField: "_id", foreignField: "_id", as: "user" } },
      { $unwind: "$user" },
      { $project: { "user._id": 1, "user.fullName": 1, "user.profilePic": 1, lastMessage: 1 } },
    ]);
    res.json(rows.map(({ user, lastMessage }) => ({ ...user, lastMessage, online: isUserOnline(user._id) })));
  } catch (error) {
    console.error("Error in getUsersForSidebar: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const getMessages = async (req, res) => {
  try {
    const { id: userToChatId } = req.params;
    if (!mongoose.isValidObjectId(userToChatId)) return res.status(400).json({ message: "Invalid user" });
    const myId = req.user._id;

    const messages = await Message.find({
      $or: [
        { senderId: myId, receiverId: userToChatId },
        { senderId: userToChatId, receiverId: myId },
      ],
    }).sort({ createdAt: 1, _id: 1 });

    res.status(200).json(messages);
  } catch (error) {
    console.log("Error in getMessages controller: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const sendMessage = async (req, res) => {
  try {
    const { text, image } = req.body;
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
