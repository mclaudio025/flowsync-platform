"use client";

import { useEffect, useState } from "react";
import { Button } from "@flowsync/design-system";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function PwaInstallPrompt({
  appName,
  enabled,
}: {
  appName: string;
  enabled: boolean;
}) {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    if (!enabled) return;

    const handleBeforeInstall = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };
    const handleInstalled = () => {
      setInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, [enabled]);

  if (!enabled) return null;

  if (installed) {
    return (
      <span style={{ fontSize: "13px", fontWeight: 600, color: "#16865B" }}>
        Aplicativo instalado
      </span>
    );
  }

  if (!deferredPrompt) {
    return (
      <span
        style={{
          fontSize: "12px",
          color: "var(--fs-text-secondary, #667085)",
        }}
      >
        PWA habilitado — adicione à tela inicial no navegador
      </span>
    );
  }

  return (
    <Button
      type="button"
      variant="secondary"
      onClick={async () => {
        await deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        if (choice.outcome === "accepted") {
          setInstalled(true);
        }
        setDeferredPrompt(null);
      }}
    >
      Instalar App {appName}
    </Button>
  );
}
