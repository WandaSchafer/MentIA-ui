import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "@fontsource-variable/unbounded";
import "@fontsource-variable/onest";
import "./index.css";

createRoot(document.getElementById("root")!).render(<App />);

if ("serviceWorker" in navigator && window.isSecureContext) {
  navigator.serviceWorker.register("/sw.js").catch(() => {
    // La pantalla sigue disponible si el navegador impide registrar el worker.
  });
}
