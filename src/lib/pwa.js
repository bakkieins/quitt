// src/lib/pwa.js
// ─── PWA Registration + Install Prompt ───────────────────────────────────────
// Verwendung in main.jsx:
//   import { registerSW } from './src/lib/pwa';
//   registerSW();
//
// Install-Banner in App:
//   import { usePWAInstall } from './src/lib/pwa';
//   const { canInstall, install } = usePWAInstall();

import { useState, useEffect } from "react";

// ─── Service Worker registrieren ─────────────────────────────────────────────
export function registerSW() {
  if (!("serviceWorker" in navigator)) return;
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("/sw.js")
      .then(reg => {
        console.log("[SW] Registered:", reg.scope);

        // Update-Check alle 60 Sekunden im Hintergrund
        setInterval(() => reg.update(), 60_000);

        // Neue Version verfügbar → User informieren
        reg.addEventListener("updatefound", () => {
          const newWorker = reg.installing;
          newWorker?.addEventListener("statechange", () => {
            if (newWorker.state === "installed" && navigator.serviceWorker.controller) {
              // Neues Update verfügbar — Banner anzeigen (via CustomEvent)
              window.dispatchEvent(new CustomEvent("sw-update-available"));
            }
          });
        });
      })
      .catch(err => console.warn("[SW] Registration failed:", err));
  });
}

// ─── Install-Prompt Hook ──────────────────────────────────────────────────────
export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [canInstall, setCanInstall]         = useState(false);
  const [isInstalled, setIsInstalled]       = useState(false);

  useEffect(() => {
    // Bereits installiert?
    if (window.matchMedia("(display-mode: standalone)").matches) {
      setIsInstalled(true);
      return;
    }

    const handler = e => {
      e.preventDefault();
      setDeferredPrompt(e);
      setCanInstall(true);
    };

    window.addEventListener("beforeinstallprompt", handler);
    window.addEventListener("appinstalled", () => {
      setCanInstall(false);
      setIsInstalled(true);
    });

    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const install = async () => {
    if (!deferredPrompt) return false;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    setCanInstall(false);
    return outcome === "accepted";
  };

  return { canInstall, isInstalled, install };
}

// ─── Update-Banner Hook ───────────────────────────────────────────────────────
export function useSWUpdate() {
  const [updateAvailable, setUpdateAvailable] = useState(false);

  useEffect(() => {
    const handler = () => setUpdateAvailable(true);
    window.addEventListener("sw-update-available", handler);
    return () => window.removeEventListener("sw-update-available", handler);
  }, []);

  const applyUpdate = () => {
    navigator.serviceWorker.controller?.postMessage({ type: "SKIP_WAITING" });
    window.location.reload();
  };

  return { updateAvailable, applyUpdate };
}

// ─── Install Banner Component ─────────────────────────────────────────────────
export function InstallBanner({ isDE }) {
  const { canInstall, install } = usePWAInstall();
  const { updateAvailable, applyUpdate } = useSWUpdate();
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  if (updateAvailable) return (
    <div style={{ background:"#EFF6FF", borderBottom:"1px solid #BFDBFE", padding:"8px 14px", display:"flex", justifyContent:"space-between", alignItems:"center", fontSize:13 }}>
      <span style={{ color:"#1D4ED8" }}>🔄 {isDE ? "Update verfügbar" : "Update available"}</span>
      <div style={{ display:"flex", gap:8 }}>
        <button onClick={applyUpdate} style={{ padding:"4px 10px", fontSize:12, background:"#1D4ED8", color:"#fff", border:"none", borderRadius:6, cursor:"pointer" }}>
          {isDE ? "Jetzt aktualisieren" : "Update now"}
        </button>
        <button onClick={() => setDismissed(true)} style={{ padding:"4px 8px", fontSize:12, background:"none", border:"none", cursor:"pointer", color:"#78786E" }}>✕</button>
      </div>
    </div>
  );

  if (canInstall) return (
    <div style={{ background:"#F0FDFA", borderBottom:"1px solid #99F6E4", padding:"8px 14px", display:"flex", justifyContent:"space-between", alignItems:"center", fontSize:13 }}>
      <span style={{ color:"#0F766E" }}>📱 {isDE ? "App auf Homescreen installieren" : "Install app on home screen"}</span>
      <div style={{ display:"flex", gap:8 }}>
        <button onClick={install} style={{ padding:"4px 10px", fontSize:12, background:"#0F766E", color:"#fff", border:"none", borderRadius:6, cursor:"pointer" }}>
          {isDE ? "Installieren" : "Install"}
        </button>
        <button onClick={() => setDismissed(true)} style={{ padding:"4px 8px", fontSize:12, background:"none", border:"none", cursor:"pointer", color:"#78786E" }}>✕</button>
      </div>
    </div>
  );

  return null;
}
