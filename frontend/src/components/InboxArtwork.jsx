import { useId } from "react";

const InboxArtwork = () => {
  const id = useId().replace(/:/g, "");
  const fill = name => `url(#${id}-${name})`;
  return (
    <div className="inbox-artwork" aria-hidden="true">
      <svg viewBox="0 0 480 280" fill="none">
        <defs>
          <radialGradient id={`${id}-light`}>
            <stop stopColor="var(--accent)" stopOpacity=".14"/>
            <stop offset="1" stopColor="var(--accent)" stopOpacity="0"/>
          </radialGradient>
          <linearGradient id={`${id}-back`} x1="205" y1="46" x2="371" y2="208" gradientUnits="userSpaceOnUse">
            <stop stopColor="var(--art-glass)"/><stop offset="1" stopColor="var(--canvas)"/>
          </linearGradient>
          <linearGradient id={`${id}-front`} x1="110" y1="74" x2="302" y2="222" gradientUnits="userSpaceOnUse">
            <stop stopColor="var(--art-light)"/><stop offset=".48" stopColor="var(--art-mid)"/><stop offset="1" stopColor="var(--accent)"/>
          </linearGradient>
          <linearGradient id={`${id}-rim`} x1="117" y1="71" x2="294" y2="221" gradientUnits="userSpaceOnUse">
            <stop stopColor="var(--art-light)"/><stop offset="1" stopColor="var(--art-deep)"/>
          </linearGradient>
        </defs>
        <ellipse cx="240" cy="145" rx="220" ry="133" fill={fill("light")}/>
        <g className="inbox-art-lines" stroke="var(--accent)" strokeOpacity=".2" strokeWidth="1">
          <ellipse cx="240" cy="148" rx="183" ry="65" transform="rotate(-12 240 148)"/>
          <ellipse cx="240" cy="148" rx="199" ry="77" transform="rotate(-12 240 148)" opacity=".55"/>
        </g>
        <g className="inbox-art-back" transform="rotate(9 288 120)">
          <rect x="201" y="51" width="169" height="132" rx="22" fill="var(--canvas)"/>
          <rect x="201" y="46" width="169" height="132" rx="22" fill={fill("back")} stroke="var(--art-deep)"/>
          <circle cx="227" cy="72" r="10" fill="var(--accent)"/>
          <path d="M247 68h76m-76 10h48" stroke="var(--art-light)" strokeWidth="4" strokeLinecap="round"/>
          <path d="M220 103h116m-116 13h86m-86 13h55" stroke="var(--art-light)" strokeWidth="4" strokeLinecap="round" opacity=".65"/>
        </g>
        <g className="inbox-art-front">
          <g transform="rotate(-8 202 150)">
            <path d="M124 81h147a22 22 0 0 1 22 22v69a22 22 0 0 1-22 22h-84l-34 23v-23h-29a22 22 0 0 1-22-22v-69a22 22 0 0 1 22-22Z" fill="var(--art-deep)"/>
            <path d="M124 75h147a22 22 0 0 1 22 22v69a22 22 0 0 1-22 22h-84l-34 23v-23h-29a22 22 0 0 1-22-22V97a22 22 0 0 1 22-22Z" fill={fill("front")} stroke={fill("rim")} strokeWidth="1.5"/>
            <path d="M125 79h141" stroke="var(--art-light)" strokeOpacity=".7" strokeWidth="1.5" strokeLinecap="round"/>
            <path d="M129 111h125m-125 18h95m-95 18h58" stroke="var(--art-ink)" strokeWidth="6" strokeLinecap="round" opacity=".8"/>
          </g>
        </g>
        <g className="inbox-art-dot" fill="var(--accent)">
          <circle cx="75" cy="107" r="2" opacity=".7"/><circle cx="388" cy="184" r="2" opacity=".65"/>
          <path d="M92 55v10m-5-5h10M379 74v8m-4-4h8" stroke="var(--accent)" strokeWidth="1.5" strokeLinecap="round" opacity=".7"/>
        </g>
      </svg>
    </div>
  );
};
export default InboxArtwork;
