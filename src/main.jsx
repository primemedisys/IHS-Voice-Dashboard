import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "./styles.css";
import "./stage-theme.css";
import "./styles/tokens.css";
import "./styles/utilities.css";
import "./styles/tailwind.css";
import "./styles/app-shell.css";

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
