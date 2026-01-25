import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import { initDevToolsProtection } from "./lib/devtools-protection";

initDevToolsProtection();

// Remove loading screen when React starts
const hideLoadingScreen = () => {
  const loadingScreen = document.getElementById("loading-screen");
  if (loadingScreen) {
    loadingScreen.style.opacity = "0";
    loadingScreen.style.transition = "opacity 0.3s ease";
    setTimeout(() => {
      loadingScreen.remove();
    }, 300);
  }
};

createRoot(document.getElementById("root")!).render(<App />);

// Hide loading screen after React renders
hideLoadingScreen();
