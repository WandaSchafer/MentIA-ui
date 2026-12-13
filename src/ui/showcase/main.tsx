import { createRoot } from "react-dom/client";
import "@fontsource-variable/unbounded";
import "@fontsource-variable/onest";
import "../../index.css";
import { Showcase } from "./Showcase";

// Página solo de desarrollo (npm run dev → /design.html) para revisar los componentes base. No entra en el build.
createRoot(document.getElementById("root")!).render(<Showcase />);
