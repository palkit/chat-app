import { useId } from "react";

const ConversationArt = () => {
  const id = useId().replace(/:/g, "");
  const paint = name => `url(#${id}-${name})`;
  return (
    <div className="conversation-art" aria-hidden="true">
      <svg viewBox="0 0 480 300" fill="none">
        <defs>
          <radialGradient id={`${id}-glow`}>
            <stop stopColor="var(--accent)" stopOpacity=".12"/>
            <stop offset=".55" stopColor="var(--accent)" stopOpacity=".07"/>
            <stop offset="1" stopColor="var(--accent)" stopOpacity="0"/>
          </radialGradient>
          <linearGradient id={`${id}-line`} x1="45" y1="65" x2="415" y2="242" gradientUnits="userSpaceOnUse">
            <stop stopColor="var(--accent)" stopOpacity="0"/>
            <stop offset=".3" stopColor="var(--accent)" stopOpacity=".3"/>
            <stop offset=".67" stopColor="var(--accent)" stopOpacity=".32"/>
            <stop offset="1" stopColor="var(--accent)" stopOpacity="0"/>
          </linearGradient>
          <linearGradient id={`${id}-face`} x1="150" y1="60" x2="310" y2="208" gradientUnits="userSpaceOnUse">
            <stop stopColor="var(--art-light)"/>
            <stop offset=".38" stopColor="var(--art-mid)"/>
            <stop offset=".78" stopColor="var(--art-deep)"/>
            <stop offset="1" stopColor="var(--art-shadow)"/>
          </linearGradient>
          <linearGradient id={`${id}-edge`} x1="160" y1="68" x2="298" y2="218" gradientUnits="userSpaceOnUse">
            <stop stopColor="var(--art-light)"/>
            <stop offset=".55" stopColor="var(--accent)"/>
            <stop offset="1" stopColor="var(--art-shadow)"/>
          </linearGradient>
          <linearGradient id={`${id}-glass`} x1="278" y1="145" x2="354" y2="210" gradientUnits="userSpaceOnUse">
            <stop stopColor="var(--art-glass)"/>
            <stop offset="1" stopColor="var(--canvas)"/>
          </linearGradient>
        </defs>
        <ellipse cx="240" cy="151" rx="218" ry="145" fill={paint("glow")}/>
        <g className="art-rings" stroke={paint("line")} strokeWidth="1">
          <ellipse cx="239" cy="155" rx="192" ry="74" transform="rotate(-17 239 155)"/>
          <ellipse cx="239" cy="155" rx="207" ry="86" transform="rotate(-17 239 155)" opacity=".65"/>
          <ellipse cx="239" cy="155" rx="174" ry="63" transform="rotate(-17 239 155)" opacity=".7"/>
        </g>
        <g className="art-sparks" fill="var(--accent)">
          <circle cx="81" cy="121" r="2" opacity=".75"/>
          <circle cx="391" cy="105" r="2.5" opacity=".75"/>
          <circle cx="133" cy="231" r="1.8" opacity=".6"/>
          <path d="M106 64v12m-6-6h12M377 219v9m-4.5-4.5h9" stroke="var(--accent)" strokeWidth="1.5" strokeLinecap="round"/>
        </g>
        <g className="art-bubble">
          <g transform="rotate(-11 232 141)">
            <path d="M168 83h119a23 23 0 0 1 23 23v59a23 23 0 0 1-23 23h-68l-35 25v-25a23 23 0 0 1-39-17v-65a23 23 0 0 1 23-23Z" fill="var(--art-shadow)"/>
            <path d="M168 76h119a23 23 0 0 1 23 23v59a23 23 0 0 1-23 23h-68l-35 25v-25a23 23 0 0 1-39-17V99a23 23 0 0 1 23-23Z" fill={paint("face")} stroke={paint("edge")} strokeWidth="1.5"/>
            <path d="M168 80h112" stroke="var(--art-light)" strokeOpacity=".75" strokeWidth="1.5" strokeLinecap="round"/>
            <path d="M173 111h103m-103 17h79m-79 17h49" stroke="var(--art-ink)" strokeOpacity=".82" strokeWidth="6" strokeLinecap="round"/>
          </g>
        </g>
        <g className="art-reply">
          <g transform="rotate(12 320 184)">
            <rect x="283" y="164" width="77" height="47" rx="16" fill="var(--art-shadow)"/>
            <rect x="283" y="160" width="77" height="47" rx="16" fill={paint("glass")} stroke="var(--art-deep)"/>
            <circle cx="302" cy="183" r="3.5" fill="var(--accent)"/>
            <circle cx="321" cy="183" r="3.5" fill="var(--accent)"/>
            <circle cx="340" cy="183" r="3.5" fill="var(--accent)"/>
          </g>
        </g>
      </svg>
    </div>
  );
};
export default ConversationArt;
