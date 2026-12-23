import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import "./design-v2.css";
import "./workspace-v2.css";
import "./chat-motion.css";
import "./polish.css";
import "./image-composer.css";
import App from "./App.jsx";

import { BrowserRouter } from "react-router-dom";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <App />
    </BrowserRouter>
  </StrictMode>
);
