import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "./styles.css";

function start() {
  createRoot(document.getElementById("root")).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  );
}

if (import.meta.env.VITE_MOCK) {
  import("./api/mockFetch.js").then((m) => {
    m.installMockFetch();
    start();
  });
} else {
  start();
}
