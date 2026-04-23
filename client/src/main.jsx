import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";

// PWA Install Prompt
let deferredPrompt;

window.addEventListener("beforeinstallprompt", (e) => {
  // Prevent Chrome 67+ from automatically showing prompt
  e.preventDefault();
  // Stash the event so it can be triggered later
  deferredPrompt = e;
  // Optionally show install UI button here
  showInstallPromotion();
});

window.addEventListener("appinstalled", (evt) => {
  console.log("PWA was installed 🎉");
  deferredPrompt = null;
  // Hide install UI if shown
});

function showInstallPromotion() {
  // Optional: Show custom install button
  // For now, log and expose globally for manual trigger
  console.log("📱 PWA ready to install! Call window.installPWA()");
}

// Global function to trigger install
window.installPWA = () => {
  if (deferredPrompt) {
    deferredPrompt.prompt();
    deferredPrompt.userChoice.then((choiceResult) => {
      if (choiceResult.outcome === "accepted") {
        console.log("PWA installed ✅");
      }
      deferredPrompt = null;
    });
  } else {
    console.log("No install prompt available");
  }
};

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
