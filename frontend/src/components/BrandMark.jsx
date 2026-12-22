const BrandMark = ({ className = "" }) => (
  <svg className={className} viewBox="0 0 40 40" fill="none" aria-hidden="true">
    <path d="M9 10.5h16.5a6 6 0 0 1 6 6v7a6 6 0 0 1-6 6H17l-6.5 4v-5.1A6 6 0 0 1 7 23v-8a4.5 4.5 0 0 1 2-4.5Z" fill="currentColor"/>
    <path d="M14 17h11M14 22h7" stroke="var(--mark-ink, #11150b)" strokeWidth="2.4" strokeLinecap="round"/>
  </svg>
);

export default BrandMark;
