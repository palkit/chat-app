import { useId } from "react";

const ConversationArt = () => {
  const id = useId().replace(/:/g, "");
  const paint = name => `url(#${id}-${name})`;
  return (
    <div className="conversation-art" aria-hidden="true">
      <svg viewBox="0 0 480 300" fill="none">
        <defs>
          <radialGradient id={`${id}-glow`}>
            <stop stopColor="#c7f36b" stopOpacity=".12"/>
            <stop offset=".55" stopColor="#8aac43" stopOpacity=".07"/>
            <stop offset="1" stopColor="#8aac43" stopOpacity="0"/>
          </radialGradient>
          <linearGradient id={`${id}-line`} x1="45" y1="65" x2="415" y2="242" gradientUnits="userSpaceOnUse">
            <stop stopColor="#b7e66b" stopOpacity="0"/>
            <stop offset=".3" stopColor="#b7e66b" stopOpacity=".3"/>
            <stop offset=".67" stopColor="#8dbd50" stopOpacity=".32"/>
            <stop offset="1" stopColor="#8dbd50" stopOpacity="0"/>
          </linearGradient>
          <linearGradient id={`${id}-face`} x1="150" y1="60" x2="310" y2="208" gradientUnits="userSpaceOnUse">
            <stop stopColor="#ecffbc"/>
            <stop offset=".38" stopColor="#cef778"/>
            <stop offset=".78" stopColor="#a4d84b"/>
            <stop offset="1" stopColor="#78ad31"/>
          </linearGradient>
          <linearGradient id={`${id}-edge`} x1="160" y1="68" x2="298" y2="218" gradientUnits="userSpaceOnUse">
            <stop stopColor="#f3ffd2"/>
            <stop offset=".55" stopColor="#a7d95b"/>
            <stop offset="1" stopColor="#527e24"/>
          </linearGradient>
          <linearGradient id={`${id}-glass`} x1="278" y1="145" x2="354" y2="210" gradientUnits="userSpaceOnUse">
            <stop stopColor="#41552a"/>
            <stop offset="1" stopColor="#182215"/>
          </linearGradient>
        </defs>
        <ellipse cx="240" cy="151" rx="218" ry="145" fill={paint("glow")}/>
        <g className="art-rings" stroke={paint("line")} strokeWidth="1">
          <ellipse cx="239" cy="155" rx="192" ry="74" transform="rotate(-17 239 155)"/>
          <ellipse cx="239" cy="155" rx="207" ry="86" transform="rotate(-17 239 155)" opacity=".65"/>
          <ellipse cx="239" cy="155" rx="174" ry="63" transform="rotate(-17 239 155)" opacity=".7"/>
        </g>
        <g className="art-sparks" fill="#c7f36b">
          <circle cx="81" cy="121" r="2" opacity=".75"/>
          <circle cx="391" cy="105" r="2.5" opacity=".75"/>
          <circle cx="133" cy="231" r="1.8" opacity=".6"/>
          <path d="M106 64v12m-6-6h12M377 219v9m-4.5-4.5h9" stroke="#c7f36b" strokeWidth="1.5" strokeLinecap="round"/>
        </g>
        <g className="art-bubble">
          <g transform="rotate(-11 232 141)">
            <path d="M168 83h119a23 23 0 0 1 23 23v59a23 23 0 0 1-23 23h-68l-35 25v-25a23 23 0 0 1-39-17v-65a23 23 0 0 1 23-23Z" fill="#547e2d"/>
            <path d="M168 76h119a23 23 0 0 1 23 23v59a23 23 0 0 1-23 23h-68l-35 25v-25a23 23 0 0 1-39-17V99a23 23 0 0 1 23-23Z" fill={paint("face")} stroke={paint("edge")} strokeWidth="1.5"/>
            <path d="M168 80h112" stroke="#fff" strokeOpacity=".6" strokeWidth="1.5" strokeLinecap="round"/>
            <path d="M173 111h103m-103 17h79m-79 17h49" stroke="#344b1c" strokeOpacity=".82" strokeWidth="6" strokeLinecap="round"/>
          </g>
        </g>
        <g className="art-reply">
          <g transform="rotate(12 320 184)">
            <rect x="283" y="164" width="77" height="47" rx="16" fill="#172112"/>
            <rect x="283" y="160" width="77" height="47" rx="16" fill={paint("glass")} stroke="#78984e"/>
            <circle cx="302" cy="183" r="3.5" fill="#c7f36b"/>
            <circle cx="321" cy="183" r="3.5" fill="#c7f36b"/>
            <circle cx="340" cy="183" r="3.5" fill="#c7f36b"/>
          </g>
        </g>
      </svg>
    </div>
  );
};
export default ConversationArt;
