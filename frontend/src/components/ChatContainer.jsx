import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowDown, Expand, X } from "lucide-react";
import { useChatStore } from "../store/useChatStore";
import { useAuthStore } from "../store/useAuthStore";
import { formatMessageTime } from "../lib/utils";
import ChatHeader from "./ChatHeader";
import MessageInput from "./MessageInput";
import MessageSkeleton from "./skeletons/MessageSkeleton";

function PhotoViewer({ src, onClose }) {
  const dialog = useRef(null);
  const [zoomed, setZoomed] = useState(false);
  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);
  return (
    <dialog ref={dialog} className="photo-viewer" onCancel={onClose} aria-label="Photo viewer">
      <div className="photo-toolbar">
        <button onClick={() => setZoomed(value => !value)}>{zoomed ? "Fit to screen" : "View full size"}</button>
        <button onClick={onClose} aria-label="Close photo"><X size={22} /></button>
      </div>
      <div className={`photo-scroll ${zoomed ? "zoomed" : ""}`}>
        <img src={src} alt="Shared photo" />
      </div>
    </dialog>
  );
}

const ChatContainer = () => {
  const { messages, getMessages, isMessagesLoading, selectedUser, users, markRead } = useChatStore();
  const authUser = useAuthStore(state => state.authUser);
  const scrollRef = useRef(null);
  const pinned = useRef(true);
  const lastMessageId = useRef(null);
  const lastReadRequest = useRef("");
  const [atBottom, setAtBottom] = useState(true);
  const [visible, setVisible] = useState(() => document.visibilityState === "visible");
  const [photo, setPhoto] = useState(null);
  const unread = users.find(user => user._id === selectedUser._id)?.unreadCount || 0;

  useEffect(() => { void getMessages(selectedUser._id); }, [selectedUser._id, getMessages]);
  useLayoutEffect(() => {
    pinned.current = true;
    lastMessageId.current = null;
    lastReadRequest.current = "";
    setAtBottom(true);
  }, [selectedUser._id]);
  useLayoutEffect(() => {
    const el = scrollRef.current;
    const latest = messages[messages.length - 1];
    if (latest?.image && lastMessageId.current && latest._id !== lastMessageId.current) {
      pinned.current = true;
      setAtBottom(true);
    }
    if (el && pinned.current) el.scrollTop = el.scrollHeight;
    lastMessageId.current = latest?._id || null;
  }, [messages, isMessagesLoading, selectedUser._id]);
  useEffect(() => {
    const update = () => {
      setVisible(document.visibilityState === "visible");
      if (document.visibilityState === "visible") lastReadRequest.current = "";
    };
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);
  useEffect(() => {
    if (!visible || !atBottom || isMessagesLoading || !unread) return;
    const incoming = messages.findLast(message => message.senderId === selectedUser._id);
    if (!incoming) return;
    const key = selectedUser._id + incoming._id;
    if (lastReadRequest.current === key) return;
    lastReadRequest.current = key;
    void markRead(selectedUser._id, incoming._id).then(ok => {
      if (!ok && lastReadRequest.current === key) lastReadRequest.current = "";
    });
  }, [visible, atBottom, isMessagesLoading, unread, messages, selectedUser._id, markRead]);

  const onScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
    pinned.current = nearBottom;
    setAtBottom(nearBottom);
  };
  const jumpToBottom = () => {
    const el = scrollRef.current;
    if (!el) return;
    pinned.current = true;
    setAtBottom(true);
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  };
  const photoLoaded = () => {
    const el = scrollRef.current;
    if (el && pinned.current) el.scrollTop = el.scrollHeight;
  };

  return (
    <section className="chat-pane">
      <ChatHeader />
      <div className="stream-area">
        {isMessagesLoading ? <MessageSkeleton /> : <div className="message-stream" ref={scrollRef} onScroll={onScroll} role="log" aria-label="Chat messages">
          {messages.length === 0 && <p className="stream-empty">Start the conversation with a message.</p>}
          {messages.map(message => {
            const sent = message.senderId === authUser?._id;
            return <div key={message._id} className={`message-item ${sent ? "sent" : "received"}`}>
              <div className={`message-bubble ${message.image ? "with-photo" : ""}`}>
                {message.image && <button className="message-photo" onClick={() => setPhoto(message.image)} aria-label="Open photo">
                  <img src={message.image} alt="Shared photo" onLoad={photoLoaded} />
                  <span><Expand size={16} /></span>
                </button>}
                {message.text && <p>{message.text}</p>}
              </div>
              <time dateTime={message.createdAt}>{formatMessageTime(message.createdAt)}</time>
            </div>;
          })}
        </div>}
        {!atBottom && !isMessagesLoading && <button className="jump-latest" onClick={jumpToBottom}>
          <ArrowDown size={17} /> {unread ? `${unread} new` : "Latest"}
        </button>}
      </div>
      <MessageInput />
      {photo && <PhotoViewer src={photo} onClose={() => setPhoto(null)} />}
    </section>
  );
};
export default ChatContainer;
