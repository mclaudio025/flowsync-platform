import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import "@flowsync/design-system/tokens.css";
import { FlowSyncThemeProvider } from "@flowsync/design-system";
import { PwaRegistrar } from "@/components/PwaRegistrar";
import { resolveStorefrontLive } from "@/lib/tenant";

export async function generateMetadata(): Promise<Metadata> {
  const headerStore = await headers();
  const tenant = await resolveStorefrontLive(headerStore.get("host"));

  if (tenant.resolutionKind === "platform_root") {
    return {
      title: "FlowSyncApps — Mapa de Profissionais Indicados & App Próprio",
      description:
        "Encontre no mapa profissionais indicados no seu bairro (eletrônica, cabeleireiro, barbearia, pedreiro, diarista, marceneiro, pet shop) ou coloque seu negócio em destaque com app próprio e WhatsApp.",
      manifest: "/manifest.webmanifest",
      appleWebApp: {
        capable: true,
        statusBarStyle: "black-translucent",
        title: "FlowSyncApps",
      },
      icons: {
        icon: "/icon-192.png",
        apple: "/icon-192.png",
      },
    };
  }

  return {
    title: `${tenant.brand.displayName} — Agendamento Online`,
    description: tenant.brand.description,
    manifest: tenant.brand.pwaEnabled ? "/manifest.webmanifest" : undefined,
    appleWebApp: tenant.brand.pwaEnabled
      ? {
          capable: true,
          statusBarStyle: "default",
          title: tenant.brand.shortName,
        }
      : undefined,
    icons: {
      icon: "/icon-192.png",
      apple: "/icon-192.png",
    },
  };
}

export async function generateViewport(): Promise<Viewport> {
  const headerStore = await headers();
  const tenant = await resolveStorefrontLive(headerStore.get("host"));
  return {
    themeColor:
      tenant.resolutionKind === "platform_root"
        ? "#F7F6F2"
        : tenant.brand.brandPrimary,
    width: "device-width",
    initialScale: 1,
  };
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const headerStore = await headers();
  const tenant = await resolveStorefrontLive(headerStore.get("host"));

  return (
    <html
      lang="pt-BR"
      style={
        {
          "--font-inter": "'Inter', system-ui, -apple-system, sans-serif",
          "--font-display":
            "'Instrument Sans', 'Inter', system-ui, -apple-system, sans-serif",
          "--font-mono":
            "'JetBrains Mono', ui-monospace, SFMono-Regular, monospace",
        } as React.CSSProperties
      }
    >
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@500;600;700&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap"
        />
      </head>
      <body style={{ fontFamily: "var(--font-inter)" }}>
        <FlowSyncThemeProvider
          theme={{
            brandPrimary: tenant.brand.brandPrimary,
            brandSecondary: tenant.brand.brandSecondary,
          }}
        >
          <PwaRegistrar enabled={tenant.brand.pwaEnabled} />
          {children}
        </FlowSyncThemeProvider>
      </body>
    </html>
  );
}
