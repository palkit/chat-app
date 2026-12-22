import { AlertCircle, MessagesSquare, Search } from "lucide-react";

const states = {
  empty: { icon: MessagesSquare, title: "No conversations yet", detail: "Your chats will appear here.", action: "Start a new chat" },
  search: { icon: Search, title: "No matching chats", detail: "Try a different name." },
  error: { icon: AlertCircle, title: "Couldn't load chats", detail: "Check your connection and try again.", action: "Try again" },
};

const SidebarEmpty = ({ kind, onAction }) => {
  const { icon: Icon, title, detail, action } = states[kind];
  return (
    <div className="sidebar-state" role="status">
      <span className="sidebar-state-icon"><Icon size={23} /></span>
      <strong>{title}</strong>
      <p>{detail}</p>
      {action && <button type="button" onClick={() => void onAction()}>{action}</button>}
    </div>
  );
};
export default SidebarEmpty;
