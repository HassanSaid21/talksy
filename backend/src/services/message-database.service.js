import mongoose from "mongoose";
import Message from "../models/Message.js";
import { getOrCreateConversation } from "./conversation.servise.js";
import Conversation from "../models/Conversation.js";

export const getMessagesBetweenUsers = async (userId, contactId) => {
  try {
    const messages = await Message.find({
      $or: [
        { senderId: userId, receiverId: contactId },
        { senderId: contactId, receiverId: userId },
      ],
    })
      .sort({ createdAt: -1 })
      .limit(50);

    return messages.reverse();
  } catch (error) {
    console.error("Error fetching messages between users:", error);
    throw error;
  }
};

export const saveMessage = async (senderId, receiverId, text, imageUrl) => {
  const session = await mongoose.startSession();

  try {
    let savedMessage;
    const writeMessage = async () => {
      savedMessage = undefined;
      const conversation = await getOrCreateConversation(senderId, receiverId, {
        session,
      });
      const [message] = await Message.create(
        [
          {
            senderId,
            receiverId,
            text,
            imageUrl,
            conversationId: conversation._id,
          },
        ],
        { session },
      );

      const lastMessageText = message.text
        ? message.text
        : message.imageUrl
          ? "Image"
          : "File";

      // Don't let a delayed concurrent write move the preview backwards.
      await Conversation.findOneAndUpdate(
        {
          _id: conversation._id,
          $or: [
            { lastMessageAt: { $exists: false } },
            { lastMessageAt: { $lte: message.createdAt } },
          ],
        },
        {
          $set: {
            lastMessage: message._id,
            lastMessageText,
            lastMessageSender: senderId,
            lastMessageAt: message.createdAt,
          },
        },
        { session },
      );

      savedMessage = message;
    };

    // withTransaction retries transient transaction errors. Retry one duplicate-key
    // race too, which can occur when both requests upsert a new conversation.
    let duplicateKeyRetries = 0;
    while (true) {
      try {
        await session.withTransaction(writeMessage);
        break;
      } catch (error) {
        if (error.code === 11000 && duplicateKeyRetries === 0) {
          duplicateKeyRetries += 1;
          continue;
        }
        throw error;
      }
    }

    if (!savedMessage) {
      throw new Error("Message transaction completed without a saved message");
    }

    return savedMessage;
  } catch (error) {
    console.error("Error sending message:", error);
    throw error;
  } finally {
    await session.endSession();
  }
};
