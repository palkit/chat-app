import { useRef, useState } from "react";
import { useChatStore } from "../store/useChatStore";
import { Image, LoaderCircle, Send, X } from "lucide-react";
import toast from "react-hot-toast";
import { prepareImageForUpload } from "../lib/prepareImageForUpload";

const MessageInput = () => {
  const [text, setText] = useState("");
  const [imagePreview, setImagePreview] = useState(null);
  const [isSending, setIsSending] = useState(false);
  const [isPreparingImage, setIsPreparingImage] = useState(false);
  const sendingRef = useRef(false);
  const fileInputRef = useRef(null);
  const { sendMessage } = useChatStore();

  const handleImageChange = async (e) => {
    const input = e.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file");
      input.value = "";
      return;
    }

    setIsPreparingImage(true);
    try {
      setImagePreview(await prepareImageForUpload(file));
    } catch (error) {
      input.value = "";
      toast.error(error.message || "Could not prepare this image");
    } finally {
      setIsPreparingImage(false);
    }
  };

  const removeImage = () => {
    setImagePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (sendingRef.current || isPreparingImage || (!text.trim() && !imagePreview)) return;

    sendingRef.current = true;
    setIsSending(true);
    try {
      await sendMessage({
        text: text.trim(),
        image: imagePreview,
      });

      // Clear form
      setText("");
      setImagePreview(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    } catch {
      // The chat store shows the server error and keeps the draft available to retry.
    } finally {
      sendingRef.current = false;
      setIsSending(false);
    }
  };

  return (
    <div className="composer">
      {imagePreview && <div className="image-preview">
        <img src={imagePreview} alt="Attachment preview" />
        <button onClick={removeImage} type="button" aria-label="Remove attachment" disabled={isSending || isPreparingImage}><X size={14} /></button>
      </div>}
      <form onSubmit={handleSendMessage} className="composer-form">
        <input type="file" accept="image/*" className="hidden" ref={fileInputRef} onChange={handleImageChange} disabled={isSending || isPreparingImage} />
        <button type="button" className="icon-button attach-button" onClick={() => fileInputRef.current?.click()} aria-label="Attach image" title="Attach image" disabled={isSending || isPreparingImage}>
          {isPreparingImage ? <LoaderCircle size={20} className="animate-spin" /> : <Image size={21} />}
        </button>
        <input type="text" className="message-input" placeholder="Write a message..." aria-label="Message"
          value={text} onChange={e => setText(e.target.value)} disabled={isSending || isPreparingImage} />
        <button type="submit" className="send-button" aria-label={isSending ? "Sending message" : "Send message"} disabled={isSending || isPreparingImage || (!text.trim() && !imagePreview)}>
          {isSending ? <LoaderCircle size={19} className="animate-spin" /> : <Send size={19} />}
        </button>
      </form>
    </div>
  );
};
export default MessageInput;
