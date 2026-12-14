import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { DirectoryExplorer } from "@/components/directory/DirectoryExplorer";
import { IconArrowRight, IconSparkles } from "@/components/icons";
import { PwaInstallPrompt } from "@/components/PwaInstallPrompt";
import {
  DIRECTORY_CATEGORIES,
  buildDirectoryItemListJsonLd,
  fetchPublicDirectory,
  getPublicSiteOrigin,
  slugifyPath,
} from "@/lib/directory";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title:
    "Mapa de Profissionais e Estabelecimentos Indicados no seu Bairro | FlowSyncApps",
  description:
    "Encontre no mapa eletrônicas, cabeleireiros, pedreiros, diaristas, marceneiros, barbearias e pet shops indicados no seu bairro com agendamento online e orçamento no WhatsApp.",
  robots: { index: true, follow: true },
};

export default async function PublicDirectoryPage({
  searchParams,
}: {
  searchParams: Promise<{ cidade?: string; categoria?: string; q?: string }>;
}) {
  const { cidade, categoria, q } = await searchParams;
  const headerStore = await headers();
  const host = headerStore.get("host");
  const origin = getPublicSiteOrigin(host, headerStore.get("x-forwarded-proto"));

  const { businesses } = await fetchPublicDirectory({
    limit: 100,
    rawHost: host,
  });

  const pageTitle =
    "Mapa de Profissionais e Estabelecimentos Indicados — FlowSyncApps";
  const jsonLd = buildDirectoryItemListJsonLd(businesses, origin, pageTitle);

  const uniqueCities = Array.from(
    new Set(
      businesses
        .map((b) => b.city?.trim())
        .filter((c): c is string => Boolean(c)),
    ),
  );

  return (
      <div
        style={{
          minHeight: "100vh",
          maxWidth: "100%",
          overflowX: "clip",
          background:
            "radial-gradient(circle at top right, rgba(34,197,94,0.12), transparent 40%), #0B1014",
          color: "#F8FAFC",
          fontFamily: "var(--font-inter, Inter, system-ui, sans-serif)",
        }}
      >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Top Navigation */}
      <header
        style={{
          borderBottom: "1px solid rgba(148, 163, 184, 0.14)",
          backgroundColor: "rgba(11, 16, 20, 0.92)",
          backdropFilter: "blur(12px)",
          position: "sticky",
          top: 0,
          zIndex: 600,
        }}
      >
        <div
          style={{
            maxWidth: "1160px",
            margin: "0 auto",
            padding: "14px 20px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "16px",
            flexWrap: "wrap",
          }}
        >
          <Link
            href="/"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "10px",
              color: "#FFFFFF",
              textDecoration: "none",
              fontWeight: 800,
              fontSize: "17px",
            }}
          >
            <span
              style={{
                width: "28px",
                height: "28px",
                borderRadius: "8px",
                background: "linear-gradient(135deg, #22C55E, #15A6A0)",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <IconSparkles size={15} color="#06120A" />
            </span>
            FlowSyncApps
          </Link>

          <nav
            aria-label="Navegação do mapa de profissionais"
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              fontSize: "13px",
              flexShrink: 0,
            }}
          >
            <PwaInstallPrompt
              appName="FlowSyncApps"
              enabled={true}
              accentColor="#22C55E"
              accentText="#06120A"
            />
            <Link
              href="/admin"
              style={{
                backgroundColor: "rgba(34, 197, 94, 0.14)",
                border: "1px solid rgba(34, 197, 94, 0.35)",
                color: "#4ADE80",
                padding: "8px 12px",
                borderRadius: "9px",
                fontWeight: 700,
                textDecoration: "none",
                whiteSpace: "nowrap",
              }}
            >
              Anunciar
            </Link>
          </nav>
        </div>
      </header>

      <main
        style={{
          maxWidth: "1160px",
          margin: "0 auto",
          padding: "24px 16px 104px",
        }}
      >
        <section style={{ maxWidth: "780px", marginBottom: "24px" }}>
          <h1
            style={{
              margin: "0 0 10px",
              fontSize: "clamp(26px, 4.2vw, 40px)",
              lineHeight: 1.12,
              letterSpacing: "-0.02em",
              fontWeight: 800,
            }}
          >
            Encontre profissionais indicados no mapa do seu bairro
          </h1>
          <p
            style={{
              margin: 0,
              fontSize: "16px",
              lineHeight: 1.55,
              color: "#94A3B8",
            }}
          >
            Eletrônicas, cabeleireiros, barbearias, pedreiros, diaristas,
            marceneiros e pet shops sempre visíveis no mapa — com agendamento
            online ou orçamento direto no WhatsApp.
          </p>
        </section>

        {/* Interactive Map + Indica+ Discovery Explorer */}
        <DirectoryExplorer
          initialBusinesses={businesses}
          initialCity={cidade ?? ""}
          initialCategory={categoria ?? ""}
          initialQuery={q ?? ""}
        />

        {/* SEO / Meta Muse Quick Regional Links */}
        <section style={{ marginTop: "40px" }}>
          <p
            style={{
              margin: "0 0 10px",
              fontSize: "12px",
              fontWeight: 700,
              color: "#64748B",
              textTransform: "uppercase",
              letterSpacing: "0.06em",
            }}
          >
            Buscas rápidas por categoria
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
            {DIRECTORY_CATEGORIES.map((cat) => {
              const targetCity = slugifyPath(
                cidade || uniqueCities[0] || "fortaleza",
              );
              return (
                <Link
                  key={cat.slug}
                  href={`/profissionais/${targetCity}/${cat.slug}`}
                  style={{
                    padding: "6px 12px",
                    borderRadius: "999px",
                    border: "1px solid rgba(148, 163, 184, 0.16)",
                    backgroundColor: "#131A20",
                    color: "#CBD5E1",
                    textDecoration: "none",
                    fontSize: "12px",
                    fontWeight: 500,
                  }}
                >
                  {cat.emoji} {cat.label} em{" "}
                  {cidade || uniqueCities[0] || "Fortaleza"}
                </Link>
              );
            })}
          </div>
        </section>

        {/* Monetization / Acquisition Banner */}
        <section
          style={{
            marginTop: "48px",
            padding: "28px 24px",
            borderRadius: "18px",
            border: "1px solid rgba(34, 197, 94, 0.35)",
            background:
              "linear-gradient(135deg, rgba(34, 197, 94, 0.16), rgba(21, 166, 160, 0.12))",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "20px",
            flexWrap: "wrap",
          }}
        >
          <div style={{ maxWidth: "640px" }}>
            <h2 style={{ margin: "0 0 8px", fontSize: "22px", color: "#FFFFFF" }}>
              Quer seu estabelecimento sempre visível e indicado no mapa?
            </h2>
            <p
              style={{
                margin: 0,
                color: "#CBD5E1",
                fontSize: "15px",
                lineHeight: 1.55,
              }}
            >
              Cadastre seu negócio em 1 minuto, marque sua posição no mapa e
              receba clientes do seu bairro, do Google e do Meta Muse — com
              página própria, agenda e botão direto para o seu WhatsApp.
            </p>
          </div>
          <Link
            href="/admin"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              padding: "13px 22px",
              borderRadius: "10px",
              backgroundColor: "#22C55E",
              color: "#06120A",
              fontWeight: 800,
              fontSize: "14px",
              textDecoration: "none",
            }}
          >
            Colocar meu negócio no mapa
            <IconArrowRight size={16} />
          </Link>
        </section>
      </main>

      {/* Native-style PWA Bottom Navigation Bar */}
      <nav
        aria-label="Menu inferior do aplicativo"
        style={{
          position: "fixed",
          bottom: 0,
          left: 0,
          right: 0,
          zIndex: 650,
          backgroundColor: "rgba(11, 16, 20, 0.96)",
          backdropFilter: "blur(12px)",
          borderTop: "1px solid rgba(148, 163, 184, 0.16)",
          padding: "8px 12px max(8px, env(safe-area-inset-bottom))",
        }}
      >
        <div
          style={{
            maxWidth: "560px",
            margin: "0 auto",
            display: "grid",
            gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
            gap: "6px",
          }}
        >
          <Link
            href="/profissionais"
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "3px",
              padding: "6px 4px",
              borderRadius: "10px",
              color: "#22C55E",
              backgroundColor: "rgba(34, 197, 94, 0.12)",
              textDecoration: "none",
              fontSize: "11px",
              fontWeight: 700,
            }}
          >
            <span style={{ fontSize: "17px", lineHeight: 1 }}>🗺️</span>
            <span>Mapa</span>
          </Link>
          <Link
            href="/admin"
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "3px",
              padding: "6px 4px",
              borderRadius: "10px",
              color: "#CBD5E1",
              textDecoration: "none",
              fontSize: "11px",
              fontWeight: 600,
            }}
          >
            <span style={{ fontSize: "17px", lineHeight: 1 }}>🏢</span>
            <span>Sou Profissional</span>
          </Link>
          <Link
            href="/"
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "3px",
              padding: "6px 4px",
              borderRadius: "10px",
              color: "#CBD5E1",
              textDecoration: "none",
              fontSize: "11px",
              fontWeight: 600,
            }}
          >
            <span style={{ fontSize: "17px", lineHeight: 1 }}>✨</span>
            <span>Planos</span>
          </Link>
        </div>
      </nav>
    </div>
  );
}
