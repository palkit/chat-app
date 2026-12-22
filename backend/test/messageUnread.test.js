import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import Message from "../src/models/message.model.js";
import { getUsersForSidebar, markMessagesRead } from "../src/controllers/message.controller.js";

const id = () => new mongoose.Types.ObjectId();
const response = () => ({
  statusCode: 200,
  set() { return this; },
  status(code) { this.statusCode = code; return this; },
  json(body) { this.body = body; return this; },
});

test("sidebar returns per-conversation unread counts", async t => {
  const me = id();
  const peer = id();
  let pipeline;
  t.mock.method(Message, "aggregate", async stages => {
    pipeline = stages;
    return [{ user: { _id: peer, fullName: "Alex" }, lastMessage: {}, unreadCount: 3 }];
  });
  const res = response();
  await getUsersForSidebar({ user: { _id: me } }, res);
  assert.equal(res.body[0].unreadCount, 3);
  assert.ok(pipeline.find(stage => stage.$group)?.$group.unreadCount);
});

test("marking read is scoped to the recipient and stops at the displayed message", async t => {
  const me = id(), peer = id(), throughId = id(), createdAt = new Date();
  let lookup, update;
  t.mock.method(Message, "findOne", query => {
    lookup = query;
    return { select() { return this; }, async lean() { return { _id: throughId, createdAt }; } };
  });
  t.mock.method(Message, "updateMany", async query => {
    update = query;
    return { modifiedCount: 0 };
  });
  const res = response();
  await markMessagesRead({ params: { id: String(peer) }, body: { throughId: String(throughId) }, user: { _id: me } }, res);
  assert.equal(String(lookup.senderId), String(peer));
  assert.equal(String(lookup.receiverId), String(me));
  assert.equal(String(update.receiverId), String(me));
  assert.equal(update.$or[1]._id.$lte, throughId);
  assert.deepEqual(res.body, { ok: true });
});

test("marking read rejects invalid message IDs", async () => {
  const res = response();
  await markMessagesRead({ params: { id: String(id()) }, body: { throughId: "invalid" }, user: { _id: id() } }, res);
  assert.equal(res.statusCode, 400);
});
