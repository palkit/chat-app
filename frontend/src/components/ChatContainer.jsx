import { Fragment, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowDown, Check, CheckCheck, ChevronLeft, ChevronRight, Download, Expand, LoaderCircle, X } from "lucide-react";
import { useChatStore } from "../store/useChatStore";
import { useAuthStore } from "../store/useAuthStore";
import { formatMessageTime } from "../lib/utils";
import toast from "react-hot-toast";
import ChatHeader from "./ChatHeader";
import MessageInput from "./MessageInput";
import MessageSkeleton from "./skeletons/MessageSkeleton";

function getMessageDateKey(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const pad = (part) => String(part).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function formatMessageDateLabel(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const today = new Date();
  const dateDay = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const todayDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const daysAgo = Math.round((todayDay - dateDay) / 86_400_000);
  if (daysAgo === 0) return "Today";
  if (daysAgo === 1) return "Yesterday";
  return date.toLocaleDateString(undefined, {
    month: "long",
    day: "numeric",
    ...(date.getFullYear() === today.getFullYear() ? {} : { year: "numeric" }),
  });
}

function PhotoViewer({ images, startIndex, onClose }) {
  const dialog = useRef(null);
  const [activeIndex, setActiveIndex] = useState(startIndex);
  const [isDownloading, setIsDownloading] = useState(false);
  const src = images[activeIndex];
  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);
  const downloadPhoto = async () => {
    if (isDownloading) return;
    setIsDownloading(true);
    let objectUrl;
    try {
      const response = await fetch(src);
      if (!response.ok) throw new Error("Could not download photo");
      const blob = await response.blob();
      objectUrl = URL.createObjectURL(blob);
      const extension = blob.type.split("/")[1]?.split(";")[0] || "jpeg";
      const now = new Date();
      const pad = (value) => String(value).padStart(2, "0");
      const date = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
      const time = `${pad(now.getHours())}.${pad(now.getMinutes())}.${pad(now.getSeconds())}`;
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = `chatty image ${date} at ${time}.${extension}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch {
      toast.error("Could not download this photo");
    } finally {
      if (objectUrl) window.setTimeout(() => URL.revokeObjectURL(objectUrl), 30000);
      setIsDownloading(false);
    }
  };
  return (
    <dialog ref={dialog} className="photo-viewer" onCancel={onClose} aria-label="Photo viewer">
      <div className="photo-toolbar">
        <div className="photo-toolbar-start">
          {images.length > 1 && <>
            <button type="button" onClick={() => setActiveIndex(index => (index - 1 + images.length) % images.length)} aria-label="Previous photo"><ChevronLeft size={19} /></button>
            <span className="photo-count">{activeIndex + 1} / {images.length}</span>
            <button type="button" onClick={() => setActiveIndex(index => (index + 1) % images.length)} aria-label="Next photo"><ChevronRight size={19} /></button>
          </>}
        </div>
        <div className="photo-toolbar-end">
          <button type="button" className="photo-download" onClick={downloadPhoto} disabled={isDownloading} aria-label="Download photo"><Download size={18} /> {isDownloading ? "Downloading…" : "Download"}</button>
          <button type="button" onClick={onClose} aria-label="Close photo"><X size={22} /></button>
        </div>
      </div>
      <div className="photo-scroll">
        <img src={src} alt="Shared photo" />
      </div>
    </dialog>
  );
}

function groupPhotoMessages(messages) {
  const rows = [];
  for (let index = 0; index < messages.length; index += 1) {
    const message = messages[index];
    if (!message.imageBatchId || message.imageBatchSize < 4 || !message.image) {
      rows.push({ type: "message", message });
      continue;
    }

    const batch = [message];
    while (index + 1 < messages.length && messages[index + 1].imageBatchId === message.imageBatchId) {
      index += 1;
      batch.push(messages[index]);
    }
    rows.push({ type: "photo-grid", id: message.imageBatchId, messages: batch });
  }
  return rows;
}

const ChatContainer = () => {
  const { messages, getMessages, getOlderMessages, isMessagesLoading, isLoadingOlderMessages, hasMoreMessages, selectedUser, users, markRead } = useChatStore();
  const authUser = useAuthStore(state => state.authUser);
  const scrollRef = useRef(null);
  const pinned = useRef(true);
  const lastMessageId = useRef(null);
  const lastReadRequest = useRef("");
  const historyAnchor = useRef(null);
  const initialPositioned = useRef(false);
  const [atBottom, setAtBottom] = useState(true);
  const [visible, setVisible] = useState(() => document.visibilityState === "visible");
  const [photo, setPhoto] = useState(null);
  const [sessionUnreadStartId, setSessionUnreadStartId] = useState(null);
  const dividerBaseLatestId = useRef(null);
  const dismissedUnreadStartId = useRef(null);
  const unread = users.find(user => user._id === selectedUser._id)?.unreadCount || 0;
  const firstUnreadMessageId = unread > 0
    ? messages.find((message) => message.senderId === selectedUser._id && !message.readAt)?._id
    : null;
  const visibleUnreadStartId = firstUnreadMessageId === dismissedUnreadStartId.current ? null : firstUnreadMessageId;
  const newMessagesStartId = sessionUnreadStartId || visibleUnreadStartId;
  const displayRows = groupPhotoMessages(messages);

  useEffect(() => { void getMessages(selectedUser._id); }, [selectedUser._id, getMessages]);
  useLayoutEffect(() => {
    pinned.current = true;
    lastMessageId.current = null;
    lastReadRequest.current = "";
    historyAnchor.current = null;
    initialPositioned.current = false;
    setSessionUnreadStartId(null);
    dividerBaseLatestId.current = null;
    dismissedUnreadStartId.current = null;
    setAtBottom(true);
  }, [selectedUser._id]);
  useLayoutEffect(() => {
    const el = scrollRef.current;
    const latest = messages[messages.length - 1];
    if (latest?.image && lastMessageId.current && latest._id !== lastMessageId.current) {
      pinned.current = true;
      setAtBottom(true);
    }
    if (el && historyAnchor.current && messages[0]?._id !== historyAnchor.current.firstId) {
      const { scrollHeight, scrollTop } = historyAnchor.current;
      el.scrollTop = el.scrollHeight - scrollHeight + scrollTop;
      pinned.current = false;
      setAtBottom(false);
      historyAnchor.current = null;
    } else if (el && !isMessagesLoading && !initialPositioned.current) {
      initialPositioned.current = true;
      const firstUnread = unread > 0
        ? messages.find((message) => message.senderId === selectedUser._id && !message.readAt)
        : null;
      const unreadRow = firstUnread
        ? el.querySelector(`[data-unread-start="${firstUnread._id}"]`) || el.querySelector(`[data-message-id="${firstUnread._id}"]`)
        : null;
      if (unreadRow) {
        setSessionUnreadStartId(firstUnread._id);
        dividerBaseLatestId.current = latest?._id || null;
        el.scrollTop += unreadRow.getBoundingClientRect().top - el.getBoundingClientRect().top - 16;
        const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
        pinned.current = nearBottom;
        setAtBottom(nearBottom);
      } else {
        el.scrollTop = el.scrollHeight;
        pinned.current = true;
        setAtBottom(true);
      }
    } else if (el && pinned.current) el.scrollTop = el.scrollHeight;
    lastMessageId.current = latest?._id || null;
  }, [messages, isMessagesLoading, unread, selectedUser._id]);
  useEffect(() => {
    if (!sessionUnreadStartId && firstUnreadMessageId && firstUnreadMessageId !== dismissedUnreadStartId.current) {
      setSessionUnreadStartId(firstUnreadMessageId);
      dividerBaseLatestId.current = messages[messages.length - 1]?._id || null;
    }
    const latest = messages[messages.length - 1];
    if (sessionUnreadStartId && latest?.senderId === authUser?._id && latest._id !== dividerBaseLatestId.current) {
      dismissedUnreadStartId.current = firstUnreadMessageId || sessionUnreadStartId;
      dividerBaseLatestId.current = latest._id;
      setSessionUnreadStartId(null);
    }
  }, [authUser?._id, firstUnreadMessageId, messages, sessionUnreadStartId]);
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

  const loadOlderMessages = () => {
    const el = scrollRef.current;
    const oldest = messages[0];
    if (!el || !oldest || !hasMoreMessages || isLoadingOlderMessages) return;
    const anchor = { scrollHeight: el.scrollHeight, scrollTop: el.scrollTop, firstId: oldest._id };
    historyAnchor.current = anchor;
    void getOlderMessages(selectedUser._id, oldest._id).then((loaded) => {
      if (!loaded && historyAnchor.current === anchor) historyAnchor.current = null;
    });
  };
  const onScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
    pinned.current = nearBottom;
    setAtBottom(nearBottom);
    if (el.scrollTop < 90) loadOlderMessages();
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
  const openPhoto = (images, index = 0) => setPhoto({ images, index });

  return (
    <section className="chat-pane">
      <ChatHeader />
      <div className="stream-area">
        {isMessagesLoading ? <MessageSkeleton /> : <div className="message-stream" ref={scrollRef} onScroll={onScroll} role="log" aria-label="Chat messages">
          {isLoadingOlderMessages ? <div className="message-history-loading" role="status"><LoaderCircle size={16} className="animate-spin" /> Loading earlier messages</div>
            : hasMoreMessages && <button type="button" className="message-history-more" onClick={loadOlderMessages}>Load earlier messages</button>}
          {messages.length === 0 && <p className="stream-empty">Start the conversation with a message.</p>}
          {displayRows.map((row, rowIndex) => {
            const message = row.type === "photo-grid" ? row.messages[0] : row.message;
            const lastMessage = row.type === "photo-grid" ? row.messages[row.messages.length - 1] : message;
            const previousRow = displayRows[rowIndex - 1];
            const previousMessage = previousRow?.type === "photo-grid" ? previousRow.messages[0] : previousRow?.message;
            const dateKey = getMessageDateKey(message.createdAt);
            const previousDateKey = previousMessage ? getMessageDateKey(previousMessage.createdAt) : null;
            const showDateDivider = dateKey && dateKey !== previousDateKey;
            const sent = message.senderId === authUser?._id;
            const isUnreadStart = row.type === "photo-grid"
              ? row.messages.some((item) => item._id === newMessagesStartId)
              : message._id === newMessagesStartId;
            return <Fragment key={row.type === "photo-grid" ? row.id : message._id}>
              {showDateDivider && <div className="message-date-divider"><span>{formatMessageDateLabel(message.createdAt)}</span></div>}
              {isUnreadStart && <div className="new-messages-divider" data-unread-start={newMessagesStartId}><span>New messages</span></div>}
              <div data-message-id={message._id} className={`message-item ${sent ? "sent" : "received"}`}>
                {row.type === "photo-grid" ? <div className="message-photo-grid">
                  {row.messages.slice(0, 4).map((photo, index) => <button key={photo._id} className={`message-photo-grid-item ${index === 3 && row.messages.length > 4 ? "has-more" : ""}`} onClick={() => openPhoto(row.messages.map(item => item.image), index)} aria-label={index === 3 && row.messages.length > 4 ? `Open photo ${index + 1} and ${row.messages.length - 4} more photos` : `Open photo ${index + 1} of ${row.messages.length}`}>
                    <img src={photo.image} alt={`Shared photo ${index + 1}`} onLoad={photoLoaded} />
                    <span>{index === 3 && row.messages.length > 4 ? `+${row.messages.length - 4}` : <Expand size={15} />}</span>
                  </button>)}
                </div> : message.image && <button className="message-photo" onClick={() => openPhoto([message.image])} aria-label="Open photo">
                  <img src={message.image} alt="Shared photo" onLoad={photoLoaded} />
                  <span><Expand size={16} /></span>
                </button>}
                {message.text && <div className="message-bubble">{message.text}</div>}
                <div className="message-meta">
                  <time dateTime={lastMessage.createdAt}>{formatMessageTime(lastMessage.createdAt)}</time>
                  {sent && <span className={`message-receipt ${lastMessage.readAt ? "is-read" : ""}`} title={lastMessage.readAt ? "Read" : "Sent"} aria-label={lastMessage.readAt ? "Read" : "Sent"}>
                    {lastMessage.readAt ? <CheckCheck size={14} /> : <Check size={14} />}
                  </span>}
                </div>
              </div>
            </Fragment>;
          })}
        </div>}
        {!atBottom && !isMessagesLoading && <button className="jump-latest" onClick={jumpToBottom}>
          <ArrowDown size={17} /> {unread ? `${unread} new` : "Latest"}
        </button>}
      </div>
      <MessageInput />
      {photo && <PhotoViewer images={photo.images} startIndex={photo.index} onClose={() => setPhoto(null)} />}
    </section>
  );
};
export default ChatContainer;
