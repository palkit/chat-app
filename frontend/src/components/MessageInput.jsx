import { useEffect, useRef, useState } from "react";
import { useChatStore } from "../store/useChatStore";
import { Image, LoaderCircle, Send } from "lucide-react";
import toast from "react-hot-toast";
import { prepareImageForUpload } from "../lib/prepareImageForUpload";
import ImageComposer from "./ImageComposer";

const MAX_ATTACHMENTS = 10;
let nextAttachmentId = 0;

const MessageInput = () => {
  const [text, setText] = useState("");
  const [images, setImages] = useState([]);
  const [editorOpen, setEditorOpen] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isPreparingImage, setIsPreparingImage] = useState(false);
  const sendingRef = useRef(false);
  const fileInputRef = useRef(null);
  const composerRef = useRef(null);
  const messageInputRef = useRef(null);
  const userMovedFocusRef = useRef(false);
  const focusAfterSendRef = useRef(false);
  const selectedUserId = useChatStore((state) => state.selectedUser?._id);
  const previousUserIdRef = useRef(selectedUserId);
  const { sendMessage } = useChatStore();

  useEffect(() => {
    const trackPointer = (event) => {
      userMovedFocusRef.current = !composerRef.current?.contains(event.target);
    };
    const trackFocus = (event) => {
      if (composerRef.current?.contains(event.target)) userMovedFocusRef.current = false;
      else if (event.target !== document.body) userMovedFocusRef.current = true;
    };
    document.addEventListener("pointerdown", trackPointer, true);
    document.addEventListener("focusin", trackFocus, true);
    return () => {
      document.removeEventListener("pointerdown", trackPointer, true);
      document.removeEventListener("focusin", trackFocus, true);
    };
  }, []);

  useEffect(() => {
    if (previousUserIdRef.current !== selectedUserId) {
      previousUserIdRef.current = selectedUserId;
      userMovedFocusRef.current = false;
    }
    if (isSending || editorOpen) return;
    if (focusAfterSendRef.current) {
      focusAfterSendRef.current = false;
      if (!userMovedFocusRef.current) messageInputRef.current?.focus({ preventScroll: true });
      return;
    }
    if (userMovedFocusRef.current) return;
    if (window.matchMedia?.("(pointer: coarse)").matches) return;
    messageInputRef.current?.focus({ preventScroll: true });
  }, [editorOpen, isSending, selectedUserId]);

  const restoreComposerFocus = () => {
    focusAfterSendRef.current = true;
  };

  const handleImageChange = async (event) => {
    const input = event.currentTarget;
    const selected = Array.from(input.files || []);
    input.value = "";
    if (!selected.length) return;

    const available = MAX_ATTACHMENTS - images.length;
    if (available <= 0) {
      toast.error(`You can send up to ${MAX_ATTACHMENTS} photos at once`);
      return;
    }
    if (selected.length > available) toast(`Only ${available} more ${available === 1 ? "photo can" : "photos can"} be added`);
    const files = selected.slice(0, available);
    const validFiles = files.filter((file) => file.type.startsWith("image/"));
    if (validFiles.length !== files.length) toast.error("Some selected files were not images");
    if (!validFiles.length) return;

    setIsPreparingImage(true);
    try {
      const results = await Promise.all(validFiles.map(async (file) => {
        try {
          return {
            id: `${Date.now()}-${nextAttachmentId++}`,
            name: file.name,
            src: await prepareImageForUpload(file),
          };
        } catch (error) {
          toast.error(`${file.name}: ${error.message || "Could not prepare this image"}`);
          return null;
        }
      }));
      const ready = results.filter(Boolean);
      if (ready.length) {
        setImages((current) => [...current, ...ready]);
        setEditorOpen(true);
      }
    } finally {
      setIsPreparingImage(false);
    }
  };

  const removeImage = (id) => {
    if (images.length === 1) setEditorOpen(false);
    setImages((current) => current.filter((image) => image.id !== id));
  };

  const sendPreparedImages = async (preparedImages) => {
    if (sendingRef.current) return false;
    sendingRef.current = true;
    setIsSending(true);
    let sentCount = 0;
    const imageBatchId = preparedImages.length >= 4
      ? (globalThis.crypto?.randomUUID?.() || `photo-${Date.now()}-${Math.random().toString(36).slice(2)}`)
      : null;
    try {
      for (const [index, photo] of preparedImages.entries()) {
        try {
          await sendMessage({
            text: sentCount === 0 ? text.trim() : "",
            image: photo.image,
            ...(imageBatchId ? { imageBatchId, imageBatchIndex: index, imageBatchSize: preparedImages.length } : {}),
          });
          sentCount += 1;
        } catch {
          if (sentCount > 0) {
            setImages((current) => current.slice(sentCount));
            setText("");
            toast.error(`${sentCount} photo${sentCount === 1 ? "" : "s"} sent. The remaining photos are still here.`);
          }
          return false;
        }
      }
      setText("");
      setImages([]);
      return true;
    } finally {
      sendingRef.current = false;
      setIsSending(false);
      restoreComposerFocus();
    }
  };

  const handleSendMessage = async (event) => {
    event.preventDefault();
    if (sendingRef.current || isPreparingImage || isSending) return;
    if (images.length) {
      setEditorOpen(true);
      return;
    }
    if (!text.trim()) return;

    sendingRef.current = true;
    setIsSending(true);
    try {
      await sendMessage({ text: text.trim(), image: null });
      setText("");
    } catch {
      // Keep the draft available if the message could not be sent.
    } finally {
      sendingRef.current = false;
      setIsSending(false);
      restoreComposerFocus();
    }
  };

  return (
    <div className="composer" ref={composerRef}>
      {images.length > 0 && <button type="button" className="attachment-draft" onClick={() => setEditorOpen(true)} disabled={isSending || isPreparingImage} aria-label={`Review ${images.length} selected photos`}>
        <span className="attachment-draft-thumbs">
          {images.slice(0, 4).map((image) => <img key={image.id} src={image.src} alt="" />)}
          {images.length > 4 && <span className="attachment-extra">+{images.length - 4}</span>}
        </span>
        <span className="attachment-draft-copy"><strong>{images.length} {images.length === 1 ? "photo" : "photos"} selected</strong><span>Review and edit before sending</span></span>
        <span className="attachment-review">Edit</span>
      </button>}
      <form onSubmit={handleSendMessage} className="composer-form" data-message-empty={!text && !images.length ? "true" : "false"}>
        <input type="file" accept="image/*" multiple className="hidden" ref={fileInputRef} onChange={handleImageChange} disabled={isSending || isPreparingImage} />
        <button type="button" className="icon-button attach-button" onClick={() => fileInputRef.current?.click()} aria-label="Attach photos" title="Attach photos" disabled={isSending || isPreparingImage}>
          {isPreparingImage ? <LoaderCircle size={20} className="animate-spin" /> : <Image size={21} />}
        </button>
        <input ref={messageInputRef} type="text" className="message-input" placeholder={images.length ? "Add a caption..." : "Write a message..."} aria-label={images.length ? "Photo caption" : "Message"}
          value={text} onChange={(event) => setText(event.target.value)} disabled={isSending || isPreparingImage} />
        <button type="submit" className="send-button" aria-label={images.length ? "Review photos before sending" : isSending ? "Sending message" : "Send message"} disabled={isSending || isPreparingImage || (!text.trim() && !images.length)}>
          {isSending ? <LoaderCircle size={19} className="animate-spin" /> : <Send size={19} />}
        </button>
      </form>
      {editorOpen && <ImageComposer
        images={images}
        caption={text}
        onCaptionChange={setText}
        busy={isPreparingImage || isSending}
        onAddMore={() => fileInputRef.current?.click()}
        onRemove={removeImage}
        onClose={() => setEditorOpen(false)}
        onSend={sendPreparedImages}
      />}
    </div>
  );
};
export default MessageInput;
