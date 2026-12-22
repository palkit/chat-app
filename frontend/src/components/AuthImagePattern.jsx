import ConversationArt from "./ConversationArt";

const AuthImagePattern = ({ title, subtitle }) => (
  <aside className="auth-art-panel">
    <div className="auth-art-content">
      <ConversationArt />
      <p className="eyebrow accent-text">Chatty workspace</p>
      <h2>{title}</h2>
      <p>{subtitle}</p>
    </div>
  </aside>
);
export default AuthImagePattern;
