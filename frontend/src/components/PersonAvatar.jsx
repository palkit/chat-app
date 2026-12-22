import { useState } from "react";

const tones = ["sage", "blue", "plum", "amber", "teal"];

const PersonAvatar = ({ person, online }) => {
  const [failedSource, setFailedSource] = useState("");
  const name = person?.fullName?.trim() || "";
  const initials = name.split(/\s+/).slice(0, 2).map(part => Array.from(part)[0]).join("").toUpperCase() || "?";
  const tone = tones[Array.from(name).reduce((sum, char) => sum + char.codePointAt(0), 0) % tones.length];
  const source = person?.profilePic;
  return (
    <span className={`avatar-wrap person-avatar avatar-${tone}`}>
      {source && source !== failedSource
        ? <img src={source} alt="" onError={() => setFailedSource(source)} />
        : <span className="avatar-initials" aria-hidden="true">{initials}</span>}
      {online !== undefined && <span className={`presence-dot ${online ? "online" : ""}`} title={online ? "Online" : "Offline"} />}
    </span>
  );
};
export default PersonAvatar;
