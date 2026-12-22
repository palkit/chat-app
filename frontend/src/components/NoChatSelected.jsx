import { MessagesSquare, MessageSquarePlus } from "lucide-react";
import InboxArtwork from "./InboxArtwork";

const NoChatSelected = ({ onNewChat }) => (
  <section className="empty-panel inbox-overview" aria-label="Conversation space">
    <div className="inbox-overview-header"><MessagesSquare size={17} /> Inbox overview</div>
    <div className="empty-content">
      <InboxArtwork />
      <h2>Your conversations</h2>
      <p className="empty-description">Select a chat to continue, or start a new one.</p>
      <button className="primary-button" onClick={onNewChat}>
        <MessageSquarePlus size={18} /> New conversation
      </button>
    </div>
  </section>
);
export default NoChatSelected;
