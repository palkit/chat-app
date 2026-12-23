import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
  {
    senderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    receiverId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    text: {
      type: String,
    },
    image: {
      type: String,
    },
    imageBatchId: {
      type: String,
      maxlength: 80,
    },
    imageBatchIndex: {
      type: Number,
      min: 0,
    },
    imageBatchSize: {
      type: Number,
      min: 1,
      max: 10,
    },
    readAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

messageSchema.index({ senderId: 1, createdAt: -1 });
messageSchema.index({ receiverId: 1, createdAt: -1 });
messageSchema.index({ receiverId: 1, senderId: 1, readAt: 1 });

const Message = mongoose.model("Message", messageSchema);

export default Message;
