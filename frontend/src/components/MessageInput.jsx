import { useRef, useState } from "react";
import { useChatStore } from "../store/useChatStore";
import { Image, Send, X } from "lucide-react";
import toast from "react-hot-toast";

const MessageInput = () => {
  const [text, setText] = useState("");
  const [imagePreview, setImagePreview] = useState(null);
  const fileInputRef = useRef(null);
  const { sendMessage } = useChatStore();

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file");
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setImagePreview(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const removeImage = () => {
    setImagePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!text.trim() && !imagePreview) return;

    try {
      await sendMessage({
        text: text.trim(),
        image: imagePreview,
      });

      // Clear form
      setText("");
      setImagePreview(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    } catch (error) {
      console.error("Failed to send message:", error);
    }
  };

  return (
    <div className="composer">
      {imagePreview && <div className="image-preview">
        <img src={imagePreview} alt="Attachment preview" />
        <button onClick={removeImage} type="button" aria-label="Remove attachment"><X size={14} /></button>
      </div>}
      <form onSubmit={handleSendMessage} className="composer-form">
        <input type="file" accept="image/*" className="hidden" ref={fileInputRef} onChange={handleImageChange} />
        <button type="button" className="icon-button attach-button" onClick={() => fileInputRef.current?.click()} aria-label="Attach image" title="Attach image">
          <Image size={21} />
        </button>
        <input type="text" className="message-input" placeholder="Write a message..." aria-label="Message"
          value={text} onChange={e => setText(e.target.value)} />
        <button type="submit" className="send-button" aria-label="Send message" disabled={!text.trim() && !imagePreview}>
          <Send size={19} />
        </button>
      </form>
    </div>
  );
};
export default MessageInput;
