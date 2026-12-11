import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import { headers } from "next/headers";
import "@flowsync/design-system/tokens.css";
import { FlowSyncThemeProvider } from "@flowsync/design-system";
import { PwaRegistrar } from "@/components/PwaRegistrar";
import { resolveStorefrontLive } from "@/lib/tenant";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-inter",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  display: "swap",
  variable: "--font-display",
});

export async function generateMetadata(): Promise<Metadata> {
  const headerStore = await headers();
  const tenant = await resolveStorefrontLive(headerStore.get("host"));

  if (tenant.resolutionKind === "platform_root") {
    return {
      title: "FlowSyncApps — Abra as portas do seu negócio para o Muse",
      description:
        "Aplicativo PWA próprio, agenda inteligente e conexão direta com o Meta Muse e agentes de IA para cabeleireiros, barbearias, manicures, pet shops e negócios locais.",
      manifest: "/manifest.webmanifest",
      appleWebApp: {
        capable: true,
        statusBarStyle: "default",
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
        ? "#0B0D12"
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
      className={`${inter.className} ${inter.variable} ${plusJakarta.variable}`}
    >
      <body>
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
