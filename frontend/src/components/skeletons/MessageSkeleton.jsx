const MessageSkeleton = () => (
  <div className="message-loading" role="status" aria-label="Loading messages">
    {Array.from({ length: 5 }, (_, index) => (
      <div key={index} className={`message-loading-row ${index % 2 ? "sent" : "received"}`}
        style={{ "--row-index": index }} aria-hidden="true">
        <span className="loading-shape loading-bubble" />
        <span className="loading-shape loading-time" />
      </div>
    ))}
  </div>
);
export default MessageSkeleton;
