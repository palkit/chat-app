const SidebarSkeleton = () => (
  <div className="sidebar-loading" role="status" aria-label="Loading conversations">
    {Array.from({ length: 4 }, (_, i) => (
      <div className="sidebar-loading-row" key={i} aria-hidden="true" style={{ "--row-index": i }}>
        <span className="loading-shape loading-avatar" />
        <span className="loading-lines">
          <span className="loading-shape loading-name" />
          <span className="loading-shape loading-preview" />
        </span>
        <span className="loading-shape loading-time" />
      </div>
    ))}
  </div>
);
export default SidebarSkeleton;
